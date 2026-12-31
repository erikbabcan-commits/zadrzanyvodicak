import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CaseState } from '../core/case-state';
import { FirebaseService } from '../core/firebase.service';
import { AlcoholCalculatorPage } from './alcohol-calculator';
import { CalculatorPage } from './calculator';
import { GuideDetailPage } from './guide-detail';
import { HomePage } from './home';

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

const clickByText = (fixture: ComponentFixture<unknown>, text: string) => {
  const nodes = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('button, a')];
  const target = nodes.find((node) => node.textContent?.includes(text));
  if (!target) throw new Error(`Na stránke chýba odkaz alebo tlačidlo „${text}“.`);
  target.click();
};

/** Pole „Nameraná hodnota alkoholu“ smie vyplniť iba vodič, nikdy portál. */
const openCalculator = () => TestBed.createComponent(CalculatorPage).componentInstance;

describe('measured alcohol value belongs to the driver', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage());
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: '**', children: [] }]),
        { provide: FirebaseService, useValue: firebaseStub },
        {
          provide: ActivatedRoute,
          useValue: { paramMap: of(convertToParamMap({ slug: 'alkohol-za-volantom-pod-1-promile' })) },
        },
      ],
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not turn a 0,00 ‰ model estimate into a measured 0,1 ‰', () => {
    // Muž 140 kg, 1× radler za 6 hodín: model ukazuje maximum 0,00 ‰.
    const fixture = TestBed.createComponent(AlcoholCalculatorPage);
    const page = fixture.componentInstance;
    page.gender.set('male');
    page.weightKg.set(140);
    page.drinkingDurationHours.set(6);
    page.fullStomach.set(true);
    page.slowMetabolismSafety.set(true);
    page.drinkCounts.set({ beer10: 0, beer12: 0, wine: 0, spirit40: 0, spirit52: 0, radler: 1 });
    fixture.detectChanges();
    expect(page.peakPermille()).toBe(0);

    clickByText(fixture, 'Kalkulačky VP');

    expect(openCalculator().calcForm.controls.alcoholValue.value).toBeNull();
  });

  it('leaves the measured value empty after choosing a scenario on the home page', () => {
    const fixture = TestBed.createComponent(HomePage);
    fixture.detectChanges();
    clickByText(fixture, 'Vyššia hodnota alkoholu alebo odmietnutie skúšky');

    const calculator = openCalculator();
    expect(calculator.calcForm.controls.reason.value).toBe('alcohol');
    expect(calculator.calcForm.controls.alcoholValue.value).toBeNull();
  });

  it('keeps the chosen reason but no alcohol value when opened from a guide', () => {
    const fixture = TestBed.createComponent(GuideDetailPage);
    fixture.detectChanges();
    clickByText(fixture, 'Spustiť kalkulačku pre túto situáciu');

    const calculator = openCalculator();
    expect(calculator.calcForm.controls.reason.value).toBe('alcohol');
    expect(calculator.calcForm.controls.alcoholValue.value).toBeNull();
  });

  it('does not create a measured zero when only the unit is switched', () => {
    const calculator = openCalculator();
    calculator.setUnit('mgl');

    expect(calculator.calcForm.controls.alcoholUnit.value).toBe('mgl');
    expect(calculator.calcForm.controls.alcoholValue.value).toBeNull();
  });

  it('restores only a value the driver saved for an alcohol case', () => {
    const state = TestBed.inject(CaseState);
    const saved = { ...state.activeInput(), retentionDate: '2026-12-01', alcoholValue: 0.62 };

    state.applyCalculationToCase({ ...saved, reason: 'alcohol' });
    expect(openCalculator().calcForm.controls.alcoholValue.value).toBe(0.62);

    state.applyCalculationToCase({ ...saved, reason: 'unpaid_fine', alcoholValue: 0 });
    expect(openCalculator().calcForm.controls.alcoholValue.value).toBeNull();
  });

  it('does not show 0.00 ‰ in the result title when no value was entered', () => {
    const state = TestBed.inject(CaseState);
    const input = { ...state.activeInput(), reason: 'alcohol' as const };

    expect(state.evaluateCalculation({ ...input, alcoholValue: 0 }).classificationTitle).not.toContain('‰');
    expect(state.evaluateCalculation({ ...input, alcoholValue: 0.62 }).classificationTitle).toContain('0.62 ‰');
  });
});
