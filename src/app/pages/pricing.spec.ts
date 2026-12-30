import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { CaseState } from '../core/case-state';
import { FirebaseService } from '../core/firebase.service';
import { SPECIALISTS_CATALOG } from '../core/legal-data';
import { DocumentsPage } from './documents';
import { ServicesPage } from './services';
import { SpecialistsPage } from './specialists';

const firebaseStub = {
  authReady: signal(false),
  authLoading: signal(false),
  currentUser: signal(null),
  isAuthenticated: signal(false),
};

describe('separation of portal fees from the independent lawyer', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: FirebaseService, useValue: firebaseStub },
      ],
    });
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
    expect(page.caseState.savedDocuments()[0].priceEur).toBe(19);
    expect(page.caseState.inquiries()[0].specialistName).toContain('Nezávislý advokát');
  });

  it('sends a general inquiry in the chosen category without inventing a partner', () => {
    expect(SPECIALISTS_CATALOG).toHaveLength(0);
    const fixture = TestBed.createComponent(SpecialistsPage);
    const page = fixture.componentInstance;
    page.matchingForm.patchValue({
      category: 'psycholog', region: 'Žilinský kraj',
      clientName: 'Test', clientPhone: '0900', clientEmail: 'a@b.sk',
    });
    page.submitMatching();
    const inquiry = TestBed.inject(CaseState).inquiries()[0];
    expect(inquiry).toMatchObject({
      category: 'psycholog', specialistName: 'Dopravný psychológ – Žilinský kraj',
    });
    expect(inquiry.specialistId).toBeUndefined();

    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Katalóg pripravujeme');
    expect(text).toContain('uložený iba v tomto zariadení');
    expect(page.partnerPlans.map((plan) => plan.priceEur)).toEqual([0, 49, 99]);
  });
});
