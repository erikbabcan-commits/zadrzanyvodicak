import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CaseState } from '../core/case-state';
import { FirebaseService } from '../core/firebase.service';
import { RETENTION_CATEGORIES, RETENTION_REASON_GROUPS, RetentionReason } from '../core/legal-data';
import { CalculatorPage } from './calculator';
import { HomePage } from './home';
import { SecondStartPage } from './second-start';

const firebaseStub = {
  authReady: signal(false),
  authLoading: signal(false),
  currentUser: signal(null),
  isAuthenticated: signal(false),
  authError: signal(null),
  syncError: signal(null),
};

const memoryStorage = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
};

const element = (fixture: ComponentFixture<unknown>) => fixture.nativeElement as HTMLElement;
const NEW_REASONS: RetentionReason[] = ['drugs', 'rehab_program', 'tax_debt', 'existing_ban'];

describe('eight retention categories', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: FirebaseService, useValue: firebaseStub },
      ],
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows all eight categories on the home page in two groups', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    const cards = [...element(fixture).querySelectorAll('[data-category]')];
    expect(cards.map((card) => card.getAttribute('data-category'))).toEqual(RETENTION_CATEGORIES.map((c) => c.id));
    expect(cards).toHaveLength(8);
    for (const group of RETENTION_REASON_GROUPS) expect(element(fixture).textContent).toContain(group.label);
  });

  it('puts the categories before the general buttons and gives each its own icon', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    const root = element(fixture);
    const last = [...root.querySelectorAll('[data-category]')].at(-1)!;
    for (const path of ['/kalkulacka', '/moj-pripad']) {
      const link = root.querySelector(`a[href="${path}"]`)!;
      expect(last.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
    expect(new Set(RETENTION_CATEGORIES.map((c) => c.icon)).size).toBe(8);
    expect(root.textContent).not.toContain('Okamžitý výpočet');
  });

  it('opens the calculator with exactly the reason the driver clicked', () => {
    const expected = RETENTION_CATEGORIES.flatMap((category) => category.choices.map((choice) => choice.reason));
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    const buttons = [...element(fixture).querySelectorAll<HTMLButtonElement>('[data-category] button, button[data-category]')];
    expect(buttons).toHaveLength(expected.length);
    buttons.forEach((button, index) => {
      button.click();
      const form = TestBed.createComponent(CalculatorPage).componentInstance.calcForm;
      expect(form.controls.reason.value).toBe(expected[index]);
      expect(form.controls.alcoholValue.value).toBeNull();
    });
  });

  it('does not turn a refused test into an alcohol measurement', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    const refusal = [...element(fixture).querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Odmietnutie skúšky');
    refusal?.click();
    const page = TestBed.createComponent(CalculatorPage).componentInstance;
    expect(page.calcForm.controls.reason.value).toBe('refusal');
    page.nextStep();
    expect(page.wizardTitles[page.wizardStep()]).toBe('Dátum a povolenie jazdy');
  });

  it('offers every reason once in the calculator', () => {
    const fixture = TestBed.createComponent(CalculatorPage);
    fixture.detectChanges();
    const values = [...element(fixture).querySelectorAll<HTMLOptionElement>('#reason-select option')].map((o) => o.value);
    expect(new Set(values).size).toBe(values.length);
    expect(values).toHaveLength(10);
    for (const reason of NEW_REASONS) expect(values).toContain(reason);
    const select = element(fixture).querySelector<HTMLSelectElement>('#reason-select')!;
    expect(select.value).toBe(fixture.componentInstance.calcForm.controls.reason.value);
  });

  it('keeps the new categories free of invented sums, deadlines and penalties', () => {
    const state = TestBed.inject(CaseState);
    for (const reason of NEW_REASONS) {
      const result = state.evaluateCalculation({ ...state.activeInput(), reason, retentionDate: '2026-12-01' });
      const text = [result.classificationTitle, result.fineRangeEur, result.banRangeText, result.summaryAdvice].join(' ');
      expect(text).not.toMatch(/\d+\s*(€|eur|dní|mesiac|rok)/i);
      expect(result.costBreakdown.filter((item) => item.mandatory)).toEqual([]);
      expect(result.requiresLawyerReview).toBe(true);
      expect(result.generatedTimeline.filter((s) => s.id !== 'step-1').every((s) => !s.dueDate)).toBe(true);
    }
  });

  it('gives each new category its own result instead of the enforcement text', () => {
    const state = TestBed.inject(CaseState);
    const title = (reason: RetentionReason) => state.evaluateCalculation({ ...state.activeInput(), reason }).classificationTitle;
    const titles = ['execution' as const, ...NEW_REASONS].map(title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('does not suggest an appeal where no retention decision is issued', () => {
    const state = TestBed.inject(CaseState);
    for (const reason of ['rehab_program', 'tax_debt', 'existing_ban', 'execution'] as const) {
      const step = state
        .evaluateCalculation({ ...state.activeInput(), reason })
        .generatedTimeline.find((s) => s.id === 'step-2-decision');
      expect(step?.actionLink).toBe('/odbornici');
    }
  });

  it('keeps the C11 wording the lawyer was asked about', () => {
    const fixture = TestBed.createComponent(SecondStartPage);
    fixture.detectChanges();
    expect(element(fixture).textContent?.replace(/\s+/g, ' ')).toContain(
      'Policajt vám musí vydať potvrdenie a preukaz odoslať dopravnému inšpektorátu najneskôr nasledujúci pracovný deň.'
    );
  });
});
