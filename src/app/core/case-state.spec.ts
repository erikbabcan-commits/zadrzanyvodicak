import { describe, expect, it } from 'vitest';
import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CaseState, formatCaseDate, selectNextAction, validCaseDate } from './case-state';
import { FirebaseService } from './firebase.service';
import { CaseReminder, TimelineStep } from './legal-data';

const step = (id: string, dueDate: string, status: TimelineStep['status'] = 'pending'): TimelineStep => ({
  id, order: 1, title: id, legalBasis: '', dueDate, description: '', status,
});
const reminder = (id: string, dueDate: string, completed = false): CaseReminder => ({
  id, title: id, dueDate, completed, note: '',
});

describe('case next action', () => {
  it('selects the earliest overdue or upcoming date across both lists', () => {
    expect(selectNextAction([step('later', '2030-01-02')], [reminder('past', '2020-01-01')])?.id).toBe('past');
  });
  it('preserves order on ties and moves invalid dates to the end', () => {
    expect(selectNextAction([step('invalid', '2024-02-30'), step('first', '2025-01-01')], [reminder('second', '2025-01-01')])?.id).toBe('first');
  });
  it('ignores completed items and the legacy example reminder', () => {
    expect(selectNextAction([step('done', '2020-01-01', 'done')], [reminder('rem-init-1', '2020-01-01'), reminder('done-rem', '', true)])).toBeNull();
  });
  it('validates and formats calendar dates without timezone shifts', () => {
    expect(validCaseDate('2024-02-30')).toBeNull();
    expect(formatCaseDate('2024-02-29')).toBe('29.02.2024');
  });
});

describe('safe calculation results', () => {
  it('does not infer legal deadlines from the date of retention', () => {
    TestBed.configureTestingModule({ providers: [CaseState, { provide: PLATFORM_ID, useValue: 'server' }, { provide: FirebaseService, useValue: {} }] });
    const state = TestBed.inject(CaseState);
    const result = state.evaluateCalculation({ ...state.activeInput(), retentionDate: '2025-01-31', imposedBanMonths: 5, tempDrivingAllowed: true });
    expect(result.halfBanDate).toBeNull();
    expect(result.tempDrivingExpiryDate).toBeNull();
    expect(result.decisionDeadlineDate).toBe('');
    expect(result.generatedTimeline.filter((item) => item.id !== 'step-1').every((item) => !item.dueDate)).toBe(true);
  });

  it('replaces old calculated deadlines while preserving completed steps and reminders', () => {
    TestBed.configureTestingModule({ providers: [CaseState, { provide: PLATFORM_ID, useValue: 'server' }, { provide: FirebaseService, useValue: {} }] });
    const state = TestBed.inject(CaseState);
    state.state.update((previous) => ({
      ...previous,
      activeInput: { ...previous.activeInput, confirmedCalculation: true },
      timeline: [{ ...previous.timeline[1], dueDate: '2026-01-01', status: 'done' }],
      reminders: [reminder('personal', '2026-12-31')],
      lastResult: { ...previous.lastResult, halfBanDate: '2026-07-01' },
    }));
    expect(state.lastResult().halfBanDate).toBeNull();
    expect(state.timeline().find((item) => item.id === 'step-2-decision')?.dueDate).toBe('');
    expect(state.timeline().find((item) => item.id === 'step-2-decision')?.status).toBe('done');
    expect(state.reminders()[0].dueDate).toBe('2026-12-31');
  });
});
