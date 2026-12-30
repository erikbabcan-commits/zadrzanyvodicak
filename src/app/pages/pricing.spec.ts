import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CaseState } from '../core/case-state';
import { FirebaseService } from '../core/firebase.service';
import { SPECIALISTS_CATALOG, SpecialistProfile } from '../core/legal-data';
import { INQUIRY_CONSENT_TEXT } from '../core/submission-mail';
import { DocumentsPage } from './documents';
import { MyCasePage } from './my-case';
import { ServicesPage } from './services';
import { SpecialistsPage } from './specialists';

const firebaseStub = {
  authReady: signal(false),
  authLoading: signal(false),
  currentUser: signal(null),
  isAuthenticated: signal(false),
  authError: signal(null),
  syncError: signal(null),
};

/** Novší Node má vlastné prázdne `localStorage`, ktoré prekryje to z jsdom. */
const memoryStorage = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
};

const respond = (ok: boolean) =>
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok, json: async () => ({ ok }) })));

describe('separation of portal fees from the independent lawyer', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    respond(true);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: FirebaseService, useValue: firebaseStub },
      ],
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    SPECIALISTS_CATALOG.length = 0;
  });

  it('never adds the lawyer fee to a service package', () => {
    const page = TestBed.createComponent(ServicesPage).componentInstance;
    page.orderForm.patchValue({ clientName: 'Test', clientPhone: '0900', clientEmail: 'a@b.sk' });
    for (const [id, price] of [['basic_49', 49], ['complete_99', 99]] as const) {
      page.selectPackage(id);
      page.interestedInLawyer.set(true);
      page.submitOrder();
      expect(page.caseState.serviceOrders()[0]).toMatchObject({
        totalPriceEur: price,
        addLawyerAppealReview: true,
      });
    }
    page.interestedInLawyer.set(false);
    page.submitOrder();
    expect(page.caseState.serviceOrders()[0].addLawyerAppealReview).toBe(false);
  });

  it('charges only for the template and still records the lawyer inquiry', () => {
    const page = TestBed.createComponent(DocumentsPage).componentInstance;
    page.selectTemplate('appeal_retention_decision_70');
    page.docForm.patchValue({
      fullName: 'Test', birthDate: '01.01.1990', address: 'Ulica 1', phone: '0900',
      authorityName: 'ODI', caseNumber: '1', customArguments: 'Text',
    });
    page.syncFormSignal();
    page.reviewedTruth.set(true);
    page.toggleLawyerReview();
    expect(page.totalPriceEur()).toBe(19);

    page.requestReview();
    expect(page.caseState.inquiries()).toHaveLength(0);

    page.docForm.patchValue({ email: 'a@b.sk' });
    page.syncFormSignal();
    page.reviewedTruth.set(true);
    page.requestReview();
    expect(page.caseState.inquiries()).toHaveLength(0);

    page.lawyerConsent.set(true);
    page.requestReview();
    expect(page.caseState.inquiries()[0].message).toContain(INQUIRY_CONSENT_TEXT);
    expect(page.caseState.savedDocuments()[0].priceEur).toBe(19);
    expect(page.caseState.inquiries()[0].specialistName).toContain('Nezávislý advokát');
  });

  it('sends a general inquiry in the chosen category without inventing a partner', async () => {
    expect(SPECIALISTS_CATALOG).toHaveLength(0);
    const fixture = TestBed.createComponent(SpecialistsPage);
    const page = fixture.componentInstance;
    page.matchingForm.patchValue({
      category: 'psycholog', region: 'Žilinský kraj',
      clientName: 'Test', clientPhone: '0900', clientEmail: 'a@b.sk',
    });
    expect(page.matchingForm.getRawValue().message).toBe('');
    page.matchingForm.patchValue({ message: 'Potrebujem posudok.' });
    page.submitMatching();
    expect(TestBed.inject(CaseState).inquiries()).toHaveLength(0);
    expect(page.formError()).toContain('súhlas');

    page.matchingForm.patchValue({ consent: true });
    page.submitMatching();
    const inquiry = TestBed.inject(CaseState).inquiries()[0];
    expect(inquiry).toMatchObject({
      category: 'psycholog', specialistName: 'Dopravný psychológ – Žilinský kraj',
      caseClassification: 'Bez výpočtu z kalkulačky',
    });
    expect(inquiry.specialistId).toBeUndefined();

    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Odosielame');
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Odoslané. Dopyt sme dostali');
    });
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Katalóg pripravujeme');
    expect(page.partnerPlans.map((plan) => plan.priceEur)).toEqual([0, 49, 99]);
  });

  it('offers the driver their own e-mail when the server does not confirm', async () => {
    respond(false);
    const page = TestBed.createComponent(ServicesPage).componentInstance;
    page.orderForm.patchValue({ clientName: 'Test', clientPhone: '0900', clientEmail: 'a@b.sk' });
    page.submitOrder();

    const fixture = TestBed.createComponent(MyCasePage);
    const root = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(root.textContent).toContain('Objednávku sa nepodarilo odoslať');
    });
    const href = root.querySelector<HTMLAnchorElement>('a[href^="mailto:support@vorkei.com"]')?.href ?? '';
    expect(decodeURIComponent(href)).toContain('Balík Kompletný servis (99 €)');
    expect(root.textContent).not.toContain('Odoslané.');

    respond(true);
    page.caseState.resend(page.caseState.serviceOrders()[0]);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(root.textContent).toContain('Zatiaľ nič neplatíte');
    });
  });

  it('orders and labels partner profiles by their plan', () => {
    const profile = (name: string, plan: SpecialistProfile['plan'], region: SpecialistProfile['region']): SpecialistProfile => ({
      id: name, name, plan, region, category: 'advokat', categoryLabel: 'Dopravný advokát', city: 'Mesto',
      specialization: '', experienceYears: 1, responseHours: 1, priceIndication: '', lowIncomeFriendly: false,
      verifiedBarOrChamberId: '', phone: '0900', email: 'a@b.sk', highlights: [],
    });
    SPECIALISTS_CATALOG.push(
      profile('Základný', 'zakladny', 'Žilinský kraj'),
      profile('Iný kraj', 'zakladny', 'Bratislavský kraj'),
      profile('Overený', 'overeny', 'Žilinský kraj'),
      profile('Líder', 'lider', 'Žilinský kraj'),
    );
    const fixture = TestBed.createComponent(SpecialistsPage);
    fixture.detectChanges();
    const cards = [...(fixture.nativeElement as HTMLElement).querySelectorAll('[data-specialist]')];
    expect(cards.map((card) => card.querySelector('h2')?.textContent?.trim())).toEqual(['Iný kraj', 'Líder', 'Overený', 'Základný']);
    expect(cards.map((card) => card.textContent?.includes('Sponzorovaný profil'))).toEqual([false, true, true, false]);
    expect(cards.map((card) => !!card.querySelector('button'))).toEqual([false, true, true, false]);
  });
});
