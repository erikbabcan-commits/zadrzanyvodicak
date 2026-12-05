import { describe, expect, it } from 'vitest';
import { formatCaseDate, selectNextAction, validCaseDate } from './case-state';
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
