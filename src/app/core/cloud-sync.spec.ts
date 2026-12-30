import { computed, PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CaseState } from './case-state';
import { FirebaseService, OperationType } from './firebase.service';
import { CaseReminder, DriverCaseState, PartnerInquiry, SavedDocument, ServicePackageOrder } from './legal-data';

interface User { uid: string }
type CloudCase = Partial<DriverCaseState>;

const reminder = (id: string): CaseReminder => ({ id, title: id, dueDate: '2030-01-01', completed: false, note: '' });
const savedDocument = (id: string): SavedDocument => ({
  id, templateId: 'return_unpaid_fine_71', title: id, priceEur: 9, requiresLawyerReview: false,
  lawyerReviewRequested: false, createdAt: '2030-01-01T00:00:00.000Z', formValues: {}, renderedText: id,
} as unknown as SavedDocument);
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** Účty v pamäti. Kým je `offline`, každé čítanie aj zápis zlyhá ako pri výpadku spojenia. */
class FakeCloud {
  offline = false;
  readonly cases = new Map<string, CloudCase>();
  readonly documents = new Map<string, SavedDocument[]>();
  readonly inquiries = new Map<string, PartnerInquiry[]>();
  readonly caseWrites: string[] = [];
  readonly documentWrites: string[] = [];
  reads = 0;
  showCase: (data: CloudCase | null) => void = () => undefined;

  readonly currentUser = signal<User | null>(null);
  readonly authReady = signal(true);
  readonly authError = signal<string | null>(null);
  readonly syncError = signal<string | null>(null);
  readonly isAuthenticated = computed(() => this.currentUser() !== null);

  private reach(): void {
    if (this.offline) throw Object.assign(new Error('offline'), { code: 'unavailable' });
  }
  async getUserCaseOnce(uid: string) {
    this.reads += 1;
    this.reach();
    return copy(this.cases.get(uid) ?? null);
  }
  async ensureAndSaveUserCase(user: User, state: DriverCaseState) {
    this.reach();
    this.caseWrites.push(user.uid);
    const { activeInput, lastResult, timeline, reminders, secondStartChecklistDoneIds } = state;
    this.cases.set(user.uid, copy({ activeInput, lastResult, timeline, reminders, secondStartChecklistDoneIds }));
  }
  async saveUserDocument(user: User, item: SavedDocument) {
    this.reach();
    this.documentWrites.push(`${user.uid}:${item.id}`);
    this.documents.set(user.uid, [copy(item), ...(this.documents.get(user.uid) ?? []).filter((d) => d.id !== item.id)]);
  }
  async deleteUserDocument(uid: string, id: string) {
    this.reach();
    this.documents.set(uid, (this.documents.get(uid) ?? []).filter((d) => d.id !== id));
  }
  async createPartnerInquiry(user: User, item: PartnerInquiry) {
    this.reach();
    this.inquiries.set(user.uid, [copy(item), ...(this.inquiries.get(user.uid) ?? [])]);
  }
  async createServiceOrder() { this.reach(); }
  subscribeUserCase(uid: string, onData: (data: CloudCase | null) => void) {
    this.showCase = onData;
    onData(copy(this.cases.get(uid) ?? null));
    return () => undefined;
  }
  subscribeUserDocuments(uid: string, onData: (items: SavedDocument[]) => void) {
    onData(copy(this.documents.get(uid) ?? []));
    return () => undefined;
  }
  subscribeUserInquiries(uid: string, onData: (items: PartnerInquiry[]) => void) {
    onData(copy(this.inquiries.get(uid) ?? []));
    return () => undefined;
  }
  subscribeUserServiceOrders(_uid: string, onData: (items: ServicePackageOrder[]) => void) {
    onData([]);
    return () => undefined;
  }
}

describe('cloud case during a lost connection', () => {
  let cloud: FakeCloud;
  const anna = { uid: 'anna' };
  const boris = { uid: 'boris' };

  /** Nová stránka: služby vzniknú odznova, úložisko prehliadača ostáva. */
  const openPage = (): CaseState => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: FirebaseService, useValue: cloud }] });
    return TestBed.inject(CaseState);
  };
  const settle = async (ms = 0) => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(ms);
    TestBed.tick();
  };
  const signIn = async (user: User | null) => {
    cloud.currentUser.set(user);
    await settle();
  };

  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => void items.set(key, value),
      removeItem: (key: string) => void items.delete(key),
    });
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    cloud = new FakeCloud();
    const template = openPage().state();
    cloud.cases.set('anna', copy({
      activeInput: { ...template.activeInput, confirmedCalculation: true, region: 'Košický kraj' },
      lastResult: template.lastResult,
      timeline: template.timeline,
      reminders: [reminder('z-uctu')],
      secondStartChecklistDoneIds: ['a'],
    }));
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('does not overwrite the account when the case could not be loaded', async () => {
    const page = openPage();
    cloud.offline = true;
    await signIn(anna);
    cloud.offline = false;
    page.addReminder('Nová', '2030-02-02', '');
    await settle();
    expect(cloud.caseWrites).toEqual([]);
    expect(cloud.cases.get('anna')?.activeInput?.region).toBe('Košický kraj');
  });

  it('loads the account after the outage and adds what changed meanwhile', async () => {
    const page = openPage();
    cloud.offline = true;
    await signIn(anna);
    page.addReminder('Nová', '2030-02-02', '');
    page.toggleTimelineStep(page.timeline()[0].id);
    page.toggleSecondStartChecklist('b');
    cloud.offline = false;
    await settle(5_000);
    for (const saved of [page.state(), cloud.cases.get('anna')!]) {
      expect(saved.activeInput?.region).toBe('Košický kraj');
      expect(saved.reminders?.map((r) => r.title).sort()).toEqual(['Nová', 'z-uctu']);
      expect(saved.timeline?.[0].status).toBe(page.timeline()[0].status);
      expect([...(saved.secondStartChecklistDoneIds ?? [])].sort()).toEqual(['a', 'b']);
    }
  });

  it('keeps a calculation confirmed during the outage, also after a page reload', async () => {
    let page = openPage();
    cloud.offline = true;
    await signIn(anna);
    page.applyCalculationToCase({ ...page.activeInput(), region: 'Žilinský kraj' });
    page = openPage();
    cloud.offline = false;
    await settle();
    expect(page.activeInput().region).toBe('Žilinský kraj');
    expect(cloud.cases.get('anna')?.activeInput?.region).toBe('Žilinský kraj');
    expect(cloud.cases.get('anna')?.reminders?.map((r) => r.id)).toContain('z-uctu');
  });

  it('does not take its own unsent write for the content of the account', async () => {
    let page = openPage();
    await signIn(anna);
    // Knižnica ohlási zápis hneď, no do databázy sa počas výpadku nedostane.
    const write = cloud.ensureAndSaveUserCase.bind(cloud);
    cloud.ensureAndSaveUserCase = (_user, state) => {
      cloud.showCase(copy(state));
      return new Promise<void>(() => undefined);
    };
    page.addReminder('Výpadok', '2030-02-02', '');
    await settle();
    cloud.ensureAndSaveUserCase = write;
    page = openPage();
    await settle();
    expect(page.reminders().map((r) => r.title)).toContain('Výpadok');
    expect(cloud.cases.get('anna')?.reminders?.map((r) => r.title)).toContain('Výpadok');
  });

  it('tries again when the browser reports a connection', async () => {
    openPage();
    cloud.offline = true;
    await signIn(anna);
    cloud.offline = false;
    window.dispatchEvent(new Event('online'));
    await settle();
    expect(cloud.reads).toBe(2);
    await settle(120_000);
    expect(cloud.reads).toBe(2);
  });

  it('keeps an unsent document through a reload and sends it once', async () => {
    let page = openPage();
    await signIn(anna);
    cloud.offline = true;
    page.saveGeneratedDocument(savedDocument('ziadost'));
    await settle();
    expect(page.notificationMessage()).toContain('po obnovení spojenia');
    cloud.offline = false;
    page = openPage();
    await settle();
    expect(page.savedDocuments().map((d) => d.id)).toEqual(['ziadost']);
    expect(cloud.documentWrites).toEqual(['anna:ziadost']);
    page = openPage();
    await settle(120_000);
    expect(cloud.documentWrites).toEqual(['anna:ziadost']);
  });

  it('says that a document is in the account only after it is', async () => {
    const page = openPage();
    await signIn(anna);
    page.saveGeneratedDocument(savedDocument('ziadost'));
    expect(page.notificationMessage()).not.toContain('zosynchronizovaný');
    await settle();
    expect(page.notificationMessage()).toContain('zosynchronizovaný');
  });

  it('does not bring back a document deleted before it was sent', async () => {
    const page = openPage();
    cloud.offline = true;
    await signIn(anna);
    page.saveGeneratedDocument(savedDocument('ziadost'));
    page.deleteSavedDocument('ziadost');
    cloud.offline = false;
    await settle(5_000);
    expect(page.savedDocuments()).toEqual([]);
    expect(cloud.documentWrites).toEqual([]);
  });

  it('sends the newer text of a document changed while the older one was on its way', async () => {
    const page = openPage();
    await signIn(anna);
    const write = cloud.saveUserDocument.bind(cloud);
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    cloud.saveUserDocument = async (user, item) => {
      await gate;
      await write(user, item);
    };
    page.saveGeneratedDocument(savedDocument('ziadost'));
    page.saveGeneratedDocument({ ...savedDocument('ziadost'), renderedText: 'novšia' });
    await settle(10_000);
    expect(page.notificationMessage()).toContain('po obnovení spojenia');
    expect(page.hasUnsentChanges()).toBe(true);
    release();
    await settle();
    expect(cloud.documents.get('anna')?.map((d) => d.renderedText)).toEqual(['novšia']);
    expect(page.hasUnsentChanges()).toBe(false);
  });

  it('removes a document from the account when it was deleted while on its way', async () => {
    const page = openPage();
    await signIn(anna);
    const write = cloud.saveUserDocument.bind(cloud);
    let release = () => undefined as void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    cloud.saveUserDocument = async (user, item) => {
      await gate;
      await write(user, item);
    };
    page.saveGeneratedDocument(savedDocument('ziadost'));
    page.deleteSavedDocument('ziadost');
    release();
    await settle();
    expect(cloud.documents.get('anna')).toEqual([]);
  });

  it('clearing the device during an outage does not clear the account', async () => {
    const page = openPage();
    cloud.offline = true;
    await signIn(anna);
    page.clearAllLocalData();
    cloud.offline = false;
    await settle(5_000);
    expect(cloud.cases.get('anna')?.reminders?.map((r) => r.id)).toEqual(['z-uctu']);
    expect(page.activeInput().region).toBe('Košický kraj');
  });

  it('stops trying after sign-out and keeps unsent records with their account', async () => {
    const page = openPage();
    cloud.offline = true;
    await signIn(anna);
    page.saveGeneratedDocument(savedDocument('annina'));
    page.addReminder('Annina', '2030-02-02', '');
    await signIn(null);
    cloud.offline = false;
    const reads = cloud.reads;
    await settle(120_000);
    expect(cloud.reads).toBe(reads);

    // Boris nemá v účte nič, preto sa prenáša obsah zariadenia. Annine neodoslané záznamy medzi ním nesmú byť.
    await signIn(boris);
    expect(cloud.documentWrites).toEqual([]);
    expect(page.savedDocuments()).toEqual([]);
    expect(cloud.cases.get('boris')?.reminders?.map((r) => r.title) ?? []).not.toContain('Annina');

    await signIn(null);
    await signIn(anna);
    expect(cloud.documentWrites).toEqual(['anna:annina']);
    expect(page.savedDocuments().map((d) => d.id)).toEqual(['annina']);
    expect(cloud.cases.get('anna')?.reminders?.map((r) => r.title)).toContain('Annina');
  });
});

describe('database errors', () => {
  it('are logged without the e-mail, name or identifiers', () => {
    TestBed.configureTestingModule({ providers: [FirebaseService, { provide: PLATFORM_ID, useValue: 'server' }] });
    const service = TestBed.inject(FirebaseService);
    Object.assign(service, {
      auth: { currentUser: { uid: 'uid-anna', email: 'anna@example.com', displayName: 'Anna', providerData: [] } },
    });
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let thrown = '';
    try {
      service.handleFirestoreError(
        Object.assign(new Error('users/uid-anna/documents/doc-7 is offline'), { code: 'unavailable' }),
        OperationType.GET,
        'users/uid-anna/documents/doc-7',
      );
    } catch (error) {
      thrown = String(error);
    }
    const text = JSON.stringify(log.mock.calls) + thrown;
    log.mockRestore();
    expect(text).not.toMatch(/uid-anna|anna@example|Anna|doc-7/);
    expect(text).toContain('unavailable');
    expect(service.syncError()).toContain('Účet je teraz nedostupný');
  });
});
