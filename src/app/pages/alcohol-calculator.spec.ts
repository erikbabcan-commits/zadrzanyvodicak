import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CaseState } from '../core/case-state';
import { FirebaseService } from '../core/firebase.service';
import { AlcoholCalculatorPage } from './alcohol-calculator';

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

const createPage = () => {
  const page = TestBed.createComponent(AlcoholCalculatorPage).componentInstance;
  return page;
};

describe('residual alcohol calculator', () => {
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

  it('keeps counting until the level reaches zero, even past 24 hours', () => {
    // Žena 60 kg, 6 piv 12°: podľa vzorca kalkulačky ide o 40 hodín, nie 24.
    const page = createPage();
    page.gender.set('female');
    page.weightKg.set(60);
    page.fullStomach.set(true);
    page.slowMetabolismSafety.set(true);
    page.drinkCounts.set({ beer10: 0, beer12: 6, wine: 0, spirit40: 0, spirit52: 0, radler: 0 });

    const points = page.rawPoints();
    const last = points[points.length - 1];

    expect(page.totalHoursToSober()).toBe(40);
    expect(last.hourOffset).toBe(40);
    expect(last.permille).toBe(0);
  });

  it('ends the hourly overview on the zero point and keeps it to eight rows', () => {
    const page = createPage();
    page.gender.set('female');
    page.weightKg.set(60);
    page.slowMetabolismSafety.set(true);
    page.drinkCounts.set({ beer10: 0, beer12: 6, wine: 0, spirit40: 0, spirit52: 0, radler: 0 });

    const snapshots = page.keyHourlySnapshots();
    expect(snapshots.length).toBeLessThanOrEqual(8);
    expect(snapshots[snapshots.length - 1].hourOffset).toBe(40);
    expect(snapshots[snapshots.length - 1].permille).toBe(0);
  });

  it('does not claim the driver may drive when no drink was entered', () => {
    const page = createPage();
    page.drinkCounts.set({ beer10: 0, beer12: 0, wine: 0, spirit40: 0, spirit52: 0, radler: 0 });

    expect(page.totalHoursToSober()).toBe(0);
    expect(page.soberDaySuffix()).not.toContain('Môžete šoférovať');
    expect(page.hasDrinks()).toBe(false);
  });

  it('does not transfer a value when no drink was entered', () => {
    const page = createPage();
    page.drinkCounts.set({ beer10: 0, beer12: 0, wine: 0, spirit40: 0, spirit52: 0, radler: 0 });

    page.transferToRetentionCalculator();

    expect(TestBed.inject(CaseState).calculationDraft()).toBeNull();
  });
});
