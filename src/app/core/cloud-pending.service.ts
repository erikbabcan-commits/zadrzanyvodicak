import { isPlatformBrowser } from '@angular/common';
import { DestroyRef, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { DriverCaseState, PartnerInquiry, SavedDocument, ServicePackageOrder } from './legal-data';

const STORAGE_KEY = 'zadrzanyvodicak_cloud_pending_v1';

/** Časť prípadu uložená v jednom dokumente účtu. Dokumenty, dopyty a objednávky sa ukladajú samostatne. */
export type CaseFields = Pick<
  DriverCaseState,
  'activeInput' | 'lastResult' | 'timeline' | 'reminders' | 'secondStartChecklistDoneIds'
>;
/** `base` je posledná podoba, o ktorej vieme, že je v účte. `local` je podoba po zmenách v zariadení. */
export interface CaseChange {
  base: CaseFields;
  local: CaseFields;
}
export type PendingRecord =
  | { type: 'document'; item: SavedDocument }
  | { type: 'inquiry'; item: PartnerInquiry }
  | { type: 'order'; item: ServicePackageOrder };

interface AccountPending {
  caseChange?: CaseChange;
  records: PendingRecord[];
}
interface PendingData {
  /** Účet, ktorému naposledy patrili údaje v zariadení. */
  owner?: string;
  accounts: Record<string, AccountPending>;
}

/** Databáza vracia polia v inom poradí, než v akom boli zapísané, preto na poradí nezáleží. */
const canonical = (value: unknown): string =>
  JSON.stringify(value, (_key, part: unknown) =>
    part && typeof part === 'object' && !Array.isArray(part)
      ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1)))
      : part,
  );
export const same = (a: unknown, b: unknown): boolean => canonical(a) === canonical(b);

export const caseFields = (state: CaseFields): CaseFields => ({
  activeInput: state.activeInput,
  lastResult: state.lastResult,
  timeline: state.timeline,
  reminders: state.reminders,
  secondStartChecklistDoneIds: state.secondStartChecklistDoneIds,
});

/** Prípad z účtu doplnený iba o to, čo človek v zariadení naozaj zmenil. Opakovanie výsledok nemení. */
export function mergeCase(cloud: CaseFields, { base, local }: CaseChange): CaseFields {
  const recalculated = !same(base.activeInput, local.activeInput);
  const changedSteps = local.timeline.filter(
    (step) => !same(step, base.timeline.find((old) => old.id === step.id)),
  );
  const timeline = recalculated
    ? local.timeline
    : [
        ...cloud.timeline.map((step) => {
          const changed = changedSteps.find((item) => item.id === step.id);
          return changed ? { ...step, status: changed.status } : step;
        }),
        ...changedSteps.filter((step) => !cloud.timeline.some((item) => item.id === step.id)),
      ];

  const changedReminders = local.reminders.filter(
    (reminder) => !same(reminder, base.reminders.find((old) => old.id === reminder.id)),
  );
  const removedReminder = (id: string) =>
    base.reminders.some((old) => old.id === id) && !local.reminders.some((item) => item.id === id);
  const reminders = [
    ...changedReminders.filter((reminder) => !cloud.reminders.some((item) => item.id === reminder.id)),
    ...cloud.reminders
      .filter((reminder) => !removedReminder(reminder.id))
      .map((reminder) => changedReminders.find((item) => item.id === reminder.id) ?? reminder),
  ];

  const before = base.secondStartChecklistDoneIds;
  const after = local.secondStartChecklistDoneIds;
  const secondStartChecklistDoneIds = [
    ...cloud.secondStartChecklistDoneIds.filter((id) => !before.includes(id) || after.includes(id)),
    ...after.filter((id) => !before.includes(id) && !cloud.secondStartChecklistDoneIds.includes(id)),
  ];

  return {
    activeInput: recalculated ? local.activeInput : cloud.activeInput,
    lastResult: recalculated ? local.lastResult : cloud.lastResult,
    timeline,
    reminders,
    secondStartChecklistDoneIds,
  };
}

/** Čo ešte nie je v účte. Uložené v zariadení osobitne pre každý účet, aby to prežilo obnovenie stránky. */
@Injectable({ providedIn: 'root' })
export class CloudPendingService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly data = signal<PendingData>(this.load());

  constructor() {
    if (!this.isBrowser) return;
    // Druhá otvorená karta mohla záznamy medzitým odoslať alebo pridať.
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) this.data.set(this.load());
    };
    window.addEventListener('storage', onStorage);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('storage', onStorage));
  }

  owner(): string | undefined {
    return this.data().owner;
  }

  setOwner(uid: string): void {
    if (this.data().owner !== uid) this.save({ ...this.data(), owner: uid });
  }

  isEmpty(uid: string): boolean {
    const account = this.data().accounts[uid];
    return !account || (!account.caseChange && account.records.length === 0);
  }

  caseChange(uid: string): CaseChange | undefined {
    return this.data().accounts[uid]?.caseChange;
  }

  setCaseChange(uid: string, caseChange: CaseChange | undefined): void {
    this.update(uid, (account) => ({ ...account, caseChange }));
  }

  records(uid: string): PendingRecord[] {
    return this.data().accounts[uid]?.records ?? [];
  }

  find(uid: string, id: string): PendingRecord | undefined {
    return this.records(uid).find((record) => record.item.id === id);
  }

  add(uid: string, record: PendingRecord): void {
    this.update(uid, (account) => ({
      ...account,
      records: [record, ...account.records.filter((old) => old.item.id !== record.item.id)],
    }));
  }

  remove(uid: string, id: string): void {
    if (!this.find(uid, id)) return;
    this.update(uid, (account) => ({
      ...account,
      records: account.records.filter((record) => record.item.id !== id),
    }));
  }

  clear(): void {
    this.data.set({ accounts: {} });
    if (this.isBrowser) localStorage.removeItem(STORAGE_KEY);
  }

  private update(uid: string, change: (account: AccountPending) => AccountPending): void {
    const { accounts, ...rest } = this.data();
    const { [uid]: current = { records: [] }, ...others } = accounts;
    const next = change(current);
    const empty = !next.caseChange && next.records.length === 0;
    this.save({ ...rest, accounts: empty ? others : { ...others, [uid]: next } });
  }

  private save(data: PendingData): void {
    this.data.set(data);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Plné alebo vypnuté úložisko nesmie zablokovať prácu na stránke.
    }
  }

  private load(): PendingData {
    if (!this.isBrowser) return { accounts: {} };
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as PendingData | null;
      return saved && typeof saved.accounts === 'object' && saved.accounts ? saved : { accounts: {} };
    } catch {
      return { accounts: {} };
    }
  }
}
