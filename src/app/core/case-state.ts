import { inject, Injectable, PLATFORM_ID, signal, computed, effect } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Unsubscribe } from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  CalculationInput,
  CalculationResult,
  CaseReminder,
  CostItem,
  DocumentTemplateId,
  DriverCaseState,
  PartnerInquiry,
  SavedDocument,
  ServicePackageOrder,
  TimelineStep,
} from './legal-data';
import { FirebaseService } from './firebase.service';
import { OutboxService, submissionKind, SubmissionRecord } from './outbox.service';
import { withInquiryConsent } from './submission-mail';

const STORAGE_KEY = 'zadrzanyvodicak_case_state_v1';

export function validCaseDate(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}

export function selectNextAction(timeline: TimelineStep[], reminders: CaseReminder[]) {
  const items = [
    ...timeline.filter((step) => step.status !== 'done').map((step) => ({
      kind: 'step' as const, id: step.id, title: step.title, dueDate: step.dueDate,
      description: step.description, actionLink: step.actionLink, actionLabel: step.actionLabel,
    })),
    ...reminders.filter((reminder) => !reminder.completed && reminder.id !== 'rem-init-1').map((reminder) => ({
      kind: 'reminder' as const, id: reminder.id, title: reminder.title, dueDate: reminder.dueDate,
      description: reminder.note, actionLink: undefined, actionLabel: undefined,
    })),
  ];
  return items.sort((a, b) => {
    const left = validCaseDate(a.dueDate);
    const right = validCaseDate(b.dueDate);
    return left && right ? left.localeCompare(right) : left ? -1 : right ? 1 : 0;
  })[0] ?? null;
}

export function formatCaseDate(value: string): string {
  const valid = validCaseDate(value);
  if (!valid) return value || 'Bez dátumu';
  const [year, month, day] = valid.split('-');
  return `${day}.${month}.${year}`;
}

@Injectable({
  providedIn: 'root',
})
export class CaseState {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);
  readonly firebase = inject(FirebaseService);
  private readonly outbox = inject(OutboxService);

  private activeUnsubscribers: Unsubscribe[] = [];
  private activeSyncedUid: string | null = null;

  private readonly defaultInput: CalculationInput = {
    reason: 'alcohol',
    alcoholValue: 0.35,
    alcoholUnit: 'permille',
    retentionDate: this.formatDateIso(new Date()),
    tempDrivingAllowed: false,
    imposedBanMonths: 0,
    repeatOffenseIn12Months: false,
    region: 'Bratislavský kraj',
  };

  readonly state = signal<DriverCaseState>(this.createInitialState());
  readonly notificationMessage = signal<string | null>(null);
  readonly preselectedTemplateId = signal<DocumentTemplateId>('return_unpaid_fine_71');
  readonly editingDocument = signal<SavedDocument | null>(null);
  readonly cloudSyncing = signal<boolean>(false);

  readonly calculationDraft = signal<CalculationInput | null>(null);
  readonly activeInput = computed(() => this.state().activeInput);
  readonly hasConfirmedCalculation = computed(() => this.state().activeInput.confirmedCalculation === true);
  readonly lastResult = computed(() => this.evaluateCalculation(this.state().activeInput));
  readonly timeline = computed(() => {
    const savedSteps = this.state().timeline;
    return this.lastResult().generatedTimeline.map((step) => ({
      ...step,
      status: savedSteps.find((saved) => saved.id === step.id)?.status ?? step.status,
    }));
  });
  readonly nextAction = computed(() => this.hasConfirmedCalculation()
    ? selectNextAction(this.timeline(), this.state().reminders)
    : null);
  readonly reminders = computed(() => this.state().reminders);
  readonly savedDocuments = computed(() => this.state().savedDocuments);
  readonly inquiries = computed(() => this.state().inquiries);
  readonly serviceOrders = computed(() => this.state().serviceOrders);
  readonly secondStartChecklistDoneIds = computed(() => this.state().secondStartChecklistDoneIds);
  readonly isCloudSynced = computed(() => this.firebase.isAuthenticated());

  readonly completedTimelineCount = computed(
    () => this.timeline().filter((step) => step.status === 'done').length
  );

  constructor() {
    if (this.isBrowser) {
      this.loadFromStorage();

      effect(() => {
        const ready = this.firebase.authReady();
        const user = this.firebase.currentUser();
        if (!ready) {
          return;
        }
        if (user) {
          if (this.activeSyncedUid !== user.uid) {
            this.activeSyncedUid = user.uid;
            void this.activateCloudSync(user);
          }
        } else {
          this.activeSyncedUid = null;
          this.detachCloudListeners();
        }
      });
    }
  }

  showNotification(message: string): void {
    this.notificationMessage.set(message);
    if (this.isBrowser) {
      window.setTimeout(() => {
        if (this.notificationMessage() === message) {
          this.notificationMessage.set(null);
        }
      }, 4500);
    }
  }

  dismissNotification(): void {
    this.notificationMessage.set(null);
  }

  evaluateCalculation(input: CalculationInput): CalculationResult {
    const retentionDateObj = this.parseDate(input.retentionDate);
    const decisionDeadlineDate = '';
    const tempDrivingExpiryDate = null;

    // Normalize alcohol to mg/l and permille (1 mg/l ≈ 2.083 permille, 0.48 mg/l ≈ 1.00 permille)
    const permille =
      input.alcoholUnit === 'permille'
        ? input.alcoholValue
        : Number((input.alcoholValue * 2.083).toFixed(2));
    const mgl =
      input.alcoholUnit === 'mgl'
        ? input.alcoholValue
        : Number((input.alcoholValue / 2.083).toFixed(2));

    let classification: CalculationResult['classification'] = 'priestupok';
    let classificationTitle = 'Orientačné posúdenie dopravnej situácie';
    let legalSection = '§ 70 ods. 1 zákona č. 8/2009 Z. z. a § 22 zákona o priestupkoch';
    let severityLevel: CalculationResult['severityLevel'] = 'medium';
    let fineRangeEur = 'Závisí od skutku, právnej kvalifikácie a rozhodnutia';
    let banRangeText = 'Závisí od rozhodnutia príslušného orgánu';
    let estimatedBanMonths = input.imposedBanMonths > 0 ? input.imposedBanMonths : 0;
    let requiresPsychEvaluation = false;
    let requiresMedicalExam = false;
    let requiresExpertCounseling = false;
    let requiresDrivingSchoolRetest = false;
    let requiresLawyerReview = false;
    let recommendedDocumentId: DocumentTemplateId = 'return_after_ban_70';
    let summaryAdvice = '';

    if (input.reason === 'unpaid_fine') {
      classification = 'administrativne_zadrzanie';
      classificationTitle = 'Prechodné zadržanie pre nezaplatenú blokovú pokutu (§ 71)';
      legalSection = '§ 71 ods. 1 a 2 zákona č. 8/2009 Z. z. o cestnej premávke';
      severityLevel = 'low';
      fineRangeEur = 'Výšku pokuty overte na doklade; ďalšie následky závisia od okolností';
      banRangeText = 'Zadržanie podľa § 71 nie je samo osebe zákazom činnosti';
      estimatedBanMonths = 0;
      recommendedDocumentId = 'return_unpaid_fine_71';
      summaryAdvice =
        'Podľa § 71 ods. 4 a 5 má úhrada počas 15 dní uvedených v potvrdení význam pre postup vrátenia. Po zaplatení informujte príslušný orgán; overte aj ďalšie nezaplatené pokuty a prípadné iné dôvody zadržania.';
    } else if (input.reason === 'refusal' || input.reason === 'alcohol') {
      classification = 'nejasna';
      classificationTitle = input.reason === 'refusal'
        ? 'Odmietnutie vyšetrenia — právne posúdenie závisí od okolností'
        : `Alkohol za volantom — právne posúdenie závisí od okolností (${permille.toFixed(2)} ‰ / cca ${mgl.toFixed(2)} mg/l)`;
      legalSection = '§ 289 Trestného zákona, § 22 zákona o priestupkoch a § 91 zákona č. 8/2009 Z. z.';
      severityLevel = 'high';
      requiresMedicalExam = true;
      requiresExpertCounseling = true;
      requiresPsychEvaluation = input.imposedBanMonths >= 24;
      requiresDrivingSchoolRetest = input.imposedBanMonths > 0;
      requiresLawyerReview = true;
      recommendedDocumentId = 'appeal_retention_decision_70';
      summaryAdvice =
        'Možný priestupok aj trestný čin sa posudzujú podľa okolností a dôkazov, nie automaticky podľa nameranej hodnoty alebo jej orientačného prepočtu. Pri dôvodnom podozrení z alkoholu alebo odmietnutia zákon upravuje preskúmanie psychiatrom a následné poradenstvo; riaďte sa doručeným rozhodnutím. Preskúšanie a ďalšie vyšetrenia závisia aj od uloženého zákazu a príslušného právneho režimu.';
    } else if (input.reason === 'serious_offense') {
      classification = 'nejasna';
      classificationTitle = 'Možné porušenie pravidiel cestnej premávky';
      legalSection = '§ 70 a § 91 zákona č. 8/2009 Z. z. · § 22 zákona o priestupkoch';
      severityLevel = 'medium';
      requiresPsychEvaluation = input.imposedBanMonths >= 24;
      requiresMedicalExam = input.imposedBanMonths >= 24;
      requiresExpertCounseling = false;
      requiresDrivingSchoolRetest = input.imposedBanMonths > 0;
      requiresLawyerReview = true;
      recommendedDocumentId = 'waiver_half_ban_14';
      summaryAdvice =
        'Postup závisí od dôvodu zadržania; rozhodnutie podľa § 70 sa nevydáva vo všetkých prípadoch. Nariadené kurzy a vyšetrenia aj lehoty si overte v rozhodnutí príslušného orgánu.';
    } else if (input.reason === 'medical_psych') {
      classification = 'administrativne_zadrzanie';
      classificationTitle = 'Zadržanie pri preskúmaní zdravotnej alebo psychickej spôsobilosti';
      legalSection = '§ 70 ods. 1 písm. c) a § 91 zákona č. 8/2009 Z. z.';
      severityLevel = 'medium';
      fineRangeEur = 'Prípadné sankcie závisia od okolností a rozhodnutia';
      banRangeText = 'Trvanie zadržania a podmienky vrátenia overte u príslušného orgánu';
      estimatedBanMonths = 0;
      requiresPsychEvaluation = true;
      requiresMedicalExam = true;
      requiresExpertCounseling = false;
      requiresDrivingSchoolRetest = false;
      requiresLawyerReview = false;
      recommendedDocumentId = 'return_after_ban_70';
      summaryAdvice =
        'Kľúčové je v stanovenej lehote absolvovať nariadené lekárske alebo dopravno-psychologické vyšetrenie a predložiť kladný posudok dopravnému inšpektorátu.';
    } else {
      // execution
      classification = 'administrativne_zadrzanie';
      classificationTitle = 'Zadržanie vodičského preukazu na základe exekučného príkazu';
      legalSection = '§ 70 ods. 10 a 11 zákona č. 8/2009 Z. z. a príslušné exekučné predpisy';
      severityLevel = 'medium';
      fineRangeEur = 'Podľa výšky vymáhaného nedoplatku / výživného v exekúcii';
      banRangeText = 'Postup závisí od exekučného príkazu a rozhodnutia príslušného orgánu';
      estimatedBanMonths = 0;
      requiresPsychEvaluation = false;
      requiresMedicalExam = false;
      requiresExpertCounseling = false;
      requiresDrivingSchoolRetest = false;
      requiresLawyerReview = true;
      recommendedDocumentId = 'appeal_retention_decision_70';
      summaryAdvice =
        'Postup a podmienky zrušenia exekučného príkazu si overte u exekútora. Samotná splátková dohoda nemusí znamenať automatické vrátenie preukazu.';
    }

    const halfBanDate = null;

    const costBreakdown: CostItem[] = [];
    if (requiresMedicalExam) {
      costBreakdown.push({
        label: 'Lekárske vyšetrenie zdravotnej spôsobilosti',
        amountMin: 40,
        amountMax: 90,
        mandatory: true,
        note: 'Rozsah vyšetrenia a prípadné odbery určí príslušný lekár',
      });
    }
    if (requiresPsychEvaluation) {
      costBreakdown.push({
        label: 'Preskúmanie psychickej spôsobilosti (psychotesty)',
        amountMin: 80,
        amountMax: 120,
        mandatory: true,
        note: 'Akreditovaný dopravný psychológ',
      });
    }
    if (requiresExpertCounseling) {
      costBreakdown.push({
        label: 'Odborné poradenstvo pre vodičov u dopravného psychológa',
        amountMin: 210,
        amountMax: 280,
        mandatory: true,
        note: 'Viacero sedení v zákonných rozostupoch podľa § 91 ods. 4',
      });
    }
    if (requiresDrivingSchoolRetest) {
      costBreakdown.push({
        label: 'Príprava v autoškole a správny poplatok za preskúšanie',
        amountMin: 75,
        amountMax: 150,
        mandatory: true,
        note: 'Rozsah preskúšania a prípadná príprava závisia od rozhodnutia; cenu overte u poskytovateľa',
      });
    }
    costBreakdown.push({
      label: 'Vzor podania alebo organizačná asistencia na zadrzanyvodicak.sk',
      amountMin: 9,
      amountMax: 99,
      mandatory: false,
      note: 'Voliteľný všeobecný vzor (9–19 €) alebo balík asistencie (49 € alebo 99 €). Bez služieb advokáta.',
    });

    const totalEstimatedMinEur = costBreakdown
      .filter((c) => c.mandatory)
      .reduce((acc, item) => acc + item.amountMin, 0);
    const totalEstimatedMaxEur = costBreakdown
      .filter((c) => c.mandatory)
      .reduce((acc, item) => acc + item.amountMax, 0);

    const generatedTimeline = this.buildTimeline(
      input,
      retentionDateObj,
      decisionDeadlineDate,
      halfBanDate,
      estimatedBanMonths,
      requiresPsychEvaluation,
      requiresMedicalExam,
      requiresDrivingSchoolRetest,
      recommendedDocumentId
    );

    return {
      classification,
      classificationTitle,
      legalSection,
      severityLevel,
      fineRangeEur,
      banRangeText,
      estimatedBanMonths,
      halfBanDate,
      decisionDeadlineDate,
      tempDrivingExpiryDate,
      requiresPsychEvaluation,
      requiresMedicalExam,
      requiresExpertCounseling,
      requiresDrivingSchoolRetest,
      requiresLawyerReview,
      recommendedDocumentId,
      summaryAdvice,
      costBreakdown,
      totalEstimatedMinEur,
      totalEstimatedMaxEur,
      generatedTimeline,
    };
  }

  applyCalculationToCase(input: CalculationInput): CalculationResult {
    const result = this.evaluateCalculation(input);
    this.preselectedTemplateId.set(result.recommendedDocumentId);
    this.state.update((prev) => ({
      ...prev,
      activeInput: { ...input, confirmedCalculation: true },
      lastResult: result,
      timeline: result.generatedTimeline,
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();
    this.syncCaseToCloud();
    this.showNotification(
      this.isCloudSynced()
        ? 'Výpočet a harmonogram lehôt boli zosynchronizované do vášho účtu.'
        : 'Výpočet a harmonogram lehôt boli uložené do sekcie Môj prípad.'
    );
    return result;
  }

  toggleTimelineStep(stepId: string): void {
    this.state.update((prev) => ({
      ...prev,
      timeline: prev.timeline.map((step) =>
        step.id === stepId
          ? { ...step, status: step.status === 'done' ? 'pending' : 'done' }
          : step
      ),
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();
    this.syncCaseToCloud();
  }

  addReminder(title: string, dueDate: string, note: string): void {
    const newReminder: CaseReminder = {
      id: 'rem-' + Date.now(),
      title: title.trim(),
      dueDate,
      note: note.trim(),
      completed: false,
    };
    this.state.update((prev) => ({
      ...prev,
      reminders: [newReminder, ...prev.reminders],
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();
    this.syncCaseToCloud();
    this.showNotification('Pripomienka bola pridaná do vášho prípadu.');
  }

  toggleReminder(reminderId: string): void {
    this.state.update((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) =>
        r.id === reminderId ? { ...r, completed: !r.completed } : r
      ),
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();
    this.syncCaseToCloud();
  }

  deleteReminder(reminderId: string): void {
    this.state.update((prev) => ({
      ...prev,
      reminders: prev.reminders.filter((r) => r.id !== reminderId),
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();
    this.syncCaseToCloud();
  }

  saveGeneratedDocument(doc: SavedDocument): void {
    this.state.update((prev) => ({
      ...prev,
      savedDocuments: [doc, ...prev.savedDocuments.filter((d) => d.id !== doc.id)],
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();

    const user = this.firebase.currentUser();
    if (user) {
      void this.firebase.saveUserDocument(user, doc, this.state()).catch(() => undefined);
    }

    this.showNotification(
      user
        ? `Dokument „${doc.title}“ bol uložený a zosynchronizovaný vo vašom účte.`
        : `Dokument „${doc.title}“ bol uložený do archívu v Môj prípad.`
    );
  }

  deleteSavedDocument(docId: string): void {
    this.state.update((prev) => ({
      ...prev,
      savedDocuments: prev.savedDocuments.filter((d) => d.id !== docId),
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();

    const user = this.firebase.currentUser();
    if (user) {
      void this.firebase.deleteUserDocument(user.uid, docId).catch(() => undefined);
    }
  }

  /**
   * Volajte iba po zaškrtnutí súhlasu s odovzdaním údajov. Záznam o súhlase sa ukladá priamo do správy.
   * `trap` je hodnota skrytého poľa proti robotom.
   */
  submitPartnerInquiry(
    inquiry: Omit<PartnerInquiry, 'id' | 'createdAt' | 'status'>,
    trap = '',
  ): PartnerInquiry {
    const user = this.firebase.currentUser();
    const createdAt = new Date().toISOString();
    const created: PartnerInquiry = {
      ...inquiry,
      message: withInquiryConsent(inquiry.message, createdAt),
      id: 'inq-' + Date.now(),
      uid: user?.uid,
      createdAt,
      status: 'Odoslaný kvalifikovaný dopyt',
    };
    this.state.update((prev) => ({
      ...prev,
      inquiries: [created, ...prev.inquiries],
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();

    if (user) {
      void this.firebase.createPartnerInquiry(user, created).catch(() => undefined);
    }
    void this.deliver(created, trap);
    return created;
  }

  submitServiceOrder(
    order: Omit<ServicePackageOrder, 'id' | 'createdAt' | 'status'>,
    trap = '',
  ): ServicePackageOrder {
    const user = this.firebase.currentUser();
    const created: ServicePackageOrder = {
      ...order,
      id: 'ord-' + Date.now(),
      uid: user?.uid,
      createdAt: new Date().toISOString(),
      status: 'Evidovaná objednávka',
    };
    this.state.update((prev) => ({
      ...prev,
      serviceOrders: [created, ...prev.serviceOrders],
      updatedAt: new Date().toISOString(),
    }));
    this.saveToStorage();

    if (user) {
      void this.firebase.createServiceOrder(user, created).catch(() => undefined);
    }
    void this.deliver(created, trap);
    return created;
  }

  /** Zhrnutie do dopytu. Bez potvrdeného výpočtu je prázdne, aby sa neodosielali predvolené hodnoty kalkulačky. */
  confirmedCaseSummary(): string {
    return this.hasConfirmedCalculation()
      ? `${this.lastResult().classificationTitle} (zadržanie dňa ${formatCaseDate(this.activeInput().retentionDate)})`
      : '';
  }

  resend(record: SubmissionRecord): void {
    void this.deliver(record);
  }

  private async deliver(record: SubmissionRecord, trap = ''): Promise<void> {
    const sent = await this.outbox.send(record, trap);
    const order = submissionKind(record) === 'objednavka';
    this.showNotification(
      sent
        ? order
          ? 'Nezáväzná objednávka je odoslaná. Ozveme sa vám s potvrdením.'
          : 'Dopyt je odoslaný. Ozveme sa vám.'
        : `${order ? 'Objednávku' : 'Dopyt'} sa nepodarilo odoslať. Pošlite nám správu zo svojho e-mailu.`
    );
  }

  toggleSecondStartChecklist(itemId: string): void {
    this.state.update((prev) => {
      const exists = prev.secondStartChecklistDoneIds.includes(itemId);
      const nextIds = exists
        ? prev.secondStartChecklistDoneIds.filter((id) => id !== itemId)
        : [...prev.secondStartChecklistDoneIds, itemId];
      return {
        ...prev,
        secondStartChecklistDoneIds: nextIds,
        updatedAt: new Date().toISOString(),
      };
    });
    this.saveToStorage();
    this.syncCaseToCloud();
  }

  exportCaseJson(): string {
    return JSON.stringify(this.state(), null, 2);
  }

  importCaseJson(rawJson: string): boolean {
    try {
      const parsed = JSON.parse(rawJson) as DriverCaseState;
      if (!parsed || !parsed.activeInput || !Array.isArray(parsed.timeline)) {
        return false;
      }
      this.state.set(parsed);
      this.saveToStorage();
      this.syncCaseToCloud();
      this.showNotification('Záloha prípadu bola úspešne obnovená.');
      return true;
    } catch {
      return false;
    }
  }

  clearAllLocalData(): void {
    const fresh = this.createInitialState();
    this.state.set(fresh);
    if (this.isBrowser) {
      window.localStorage.removeItem(STORAGE_KEY);
      this.outbox.clear();
    }
    this.syncCaseToCloud();
    this.showNotification('Lokálne údaje z prehliadača boli vymazané a prípad bol resetovaný.');
  }

  private async activateCloudSync(user: User): Promise<void> {
    this.detachCloudListeners();
    this.cloudSyncing.set(true);
    try {
      const existingCloud = await this.firebase.getUserCaseOnce(user.uid);
      if (!existingCloud) {
        // First sign-in: migrate current local state + documents + inquiries + orders into Firestore
        const localSnapshot = this.state();
        await this.firebase.ensureAndSaveUserCase(user, localSnapshot);

        for (const docItem of localSnapshot.savedDocuments) {
          await this.firebase.saveUserDocument(user, docItem, localSnapshot);
        }
        for (const inq of localSnapshot.inquiries) {
          await this.firebase.createPartnerInquiry(user, inq);
        }
        for (const ord of localSnapshot.serviceOrders) {
          await this.firebase.createServiceOrder(user, ord);
        }
        this.showNotification(
          'Účet Google bol pripojený — váš prípad je teraz uložený vo vašom účte.'
        );
      }

      const unsubCase = this.firebase.subscribeUserCase(user.uid, (partial) => {
        if (!partial || !partial.activeInput || !partial.lastResult) {
          return;
        }
        this.state.update((prev) => ({
          ...prev,
          activeInput: partial.activeInput ?? prev.activeInput,
          lastResult: partial.lastResult ?? prev.lastResult,
          timeline: partial.timeline ?? prev.timeline,
          reminders: partial.reminders ?? prev.reminders,
          secondStartChecklistDoneIds:
            partial.secondStartChecklistDoneIds ?? prev.secondStartChecklistDoneIds,
          updatedAt: partial.updatedAt ?? prev.updatedAt,
        }));
        this.saveToStorage();
      });

      const unsubDocs = this.firebase.subscribeUserDocuments(user.uid, (docs) => {
        this.state.update((prev) => ({
          ...prev,
          savedDocuments: docs,
        }));
        this.saveToStorage();
      });

      const unsubInquiries = this.firebase.subscribeUserInquiries(user.uid, (inquiries) => {
        this.state.update((prev) => ({
          ...prev,
          inquiries,
        }));
        this.saveToStorage();
      });

      const unsubOrders = this.firebase.subscribeUserServiceOrders(user.uid, (orders) => {
        this.state.update((prev) => ({
          ...prev,
          serviceOrders: orders,
        }));
        this.saveToStorage();
      });

      this.activeUnsubscribers = [unsubCase, unsubDocs, unsubInquiries, unsubOrders];
    } catch {
      // Structured error already recorded by FirebaseService.handleFirestoreError
    } finally {
      this.cloudSyncing.set(false);
    }
  }

  private detachCloudListeners(): void {
    for (const unsub of this.activeUnsubscribers) {
      unsub();
    }
    this.activeUnsubscribers = [];
  }

  private syncCaseToCloud(): void {
    const user = this.firebase.currentUser();
    if (!user) {
      return;
    }
    void this.firebase.ensureAndSaveUserCase(user, this.state()).catch(() => undefined);
  }

  private createInitialState(): DriverCaseState {
    const initialResult = this.evaluateCalculation(this.defaultInput);
    return {
      activeInput: this.defaultInput,
      lastResult: initialResult,
      timeline: initialResult.generatedTimeline,
      reminders: [],
      savedDocuments: [],
      inquiries: [],
      serviceOrders: [],
      secondStartChecklistDoneIds: ['chk-1'],
      updatedAt: new Date().toISOString(),
    };
  }

  private buildTimeline(
    input: CalculationInput,
    retentionDateObj: Date,
    decisionDeadlineDate: string,
    halfBanDate: string | null,
    estimatedBanMonths: number,
    requiresPsych: boolean,
    requiresMedical: boolean,
    requiresRetest: boolean,
    recommendedDocId: DocumentTemplateId
  ): TimelineStep[] {
    const steps: TimelineStep[] = [
      {
        id: 'step-1',
        order: 1,
        title: 'Prevzatie potvrdenia o zadržaní vodičského preukazu',
        legalBasis: '§ 70 ods. 4 / § 71 ods. 2 zákona č. 8/2009 Z. z.',
        dueDate: input.retentionDate,
        description: input.tempDrivingAllowed
          ? 'Rozsah a trvanie povolenej jazdy si overte na potvrdení; povolenie platí len na území SR.'
          : 'Potvrdenie bez povolenia ďalšej jazdy — od tohto momentu nesmiete viesť motorové vozidlo.',
        status: 'done',
      },
    ];

    if (input.reason === 'unpaid_fine') {
      steps.push(
        {
          id: 'step-2-fine',
          order: 2,
          title: 'Overenie lehoty a úhrada uloženej pokuty',
          legalBasis: '§ 71 ods. 2 zákona č. 8/2009 Z. z.',
          dueDate: decisionDeadlineDate,
          description:
            'Uskutočnite platbu poštovým poukazom alebo prevodom a uschovajte si potvrdenie o zaplatení.',
          status: 'urgent',
        },
        {
          id: 'step-3-fine-doc',
          order: 3,
          title: 'Podanie žiadosti o bezodkladné vrátenie vodičského preukazu',
          legalBasis: '§ 71 ods. 4 až 8 zákona č. 8/2009 Z. z.',
          dueDate: decisionDeadlineDate,
          description:
            'Postupujte podľa potvrdenia a informujte príslušný orgán o úhrade. Písomná žiadosť nie je vždy podmienkou; zohľadnite aj prípadné ďalšie neuhradené pokuty a iné dôvody zadržania.',
          status: 'pending',
          actionLink: '/dokumenty',
          actionLabel: 'Vygenerovať žiadosť (§ 71)',
        }
      );
      return steps;
    }

    steps.push({
      id: 'step-2-decision',
      order: 2,
      title: input.reason === 'execution' ? 'Overenie exekučného príkazu a ďalšieho postupu' : 'Overenie ďalšieho postupu po zadržaní',
      legalBasis: '§ 70 zákona č. 8/2009 Z. z.',
      dueDate: decisionDeadlineDate,
      description:
        input.reason === 'execution'
          ? 'Postup riešte s príslušným exekútorom alebo správcom dane; vzor odvolania proti rozhodnutiu o zadržaní nemusí byť vhodný.'
          : 'Pri niektorých dôvodoch zadržania sa rozhodnutie o zadržaní nevydáva. Ak rozhodnutie dostanete, riaďte sa jeho poučením a lehotu na opravný prostriedok overte podľa dátumu doručenia.',
      status: 'urgent',
      actionLink: input.reason === 'execution' ? '/odbornici' : '/dokumenty',
      actionLabel: input.reason === 'execution' ? 'Vyhľadať odborníka' : 'Pripraviť odvolanie / kontrolu',
    });

    if (requiresMedical || requiresPsych) {
      const examDate = '';
      steps.push({
        id: 'step-3-exams',
        order: 3,
        title: 'Lekárske vyšetrenie a odborné poradenstvo u dopravného psychológa',
        legalBasis: '§ 89, § 90 a § 91 ods. 4 zákona č. 8/2009 Z. z.',
        dueDate: examDate,
        description:
          'Podľa rozhodnutia si overte, ktoré vyšetrenia alebo odborné poradenstvo sú vo vašom prípade nariadené a dokedy ich treba absolvovať.',
        status: 'pending',
        actionLink: '/odbornici',
        actionLabel: 'Vyhľadať psychológa / lekára',
      });
    }

    if (input.reason !== 'medical_psych' && input.reason !== 'execution') {
      steps.push({
        id: 'step-4-half',
        order: 4,
        title: 'Možnosť podať žiadosť o upustenie od výkonu zvyšku zákazu (1/2 trestu)',
        legalBasis: '§ 14 ods. 3 zákona o priestupkoch / § 69 TZ',
        dueDate: halfBanDate ?? '',
        description:
          'Možnosť žiadosti, započítanie doby zadržania a presný dátum si overte podľa právoplatného rozhodnutia a okolností prípadu. Vyhovenie nie je automatické.',
        status: 'pending',
        actionLink: '/dokumenty',
        actionLabel: 'Pripraviť žiadosť po 1/2 zákazu',
      });
    }

    const fullEndDate = '';
    steps.push({
      id: 'step-5-return',
      order: 5,
      title: input.reason === 'execution'
        ? 'Overenie vrátenia preukazu po exekúcii'
        : requiresRetest
          ? 'Overenie preskúšania a vrátenia vodičského preukazu'
          : 'Overenie postupu vrátenia vodičského preukazu',
      legalBasis: '§ 70 a § 91 až 92 zákona č. 8/2009 Z. z.',
      dueDate: fullEndDate,
      description:
        'Podmienky vrátenia a požadované prílohy overte podľa rozhodnutia a u príslušného orgánu.',
      status: 'pending',
      actionLink: input.reason === 'execution' ? '/odbornici' : '/dokumenty',
      actionLabel: input.reason === 'execution'
        ? 'Vyhľadať odborníka'
        : recommendedDocId === 'return_after_ban_70' ? 'Vygenerovať žiadosť o vrátenie' : 'Otvoriť generátor',
    });

    return steps;
  }

  private saveToStorage(): void {
    if (!this.isBrowser) {
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state()));
    } catch {
      // Ignore storage quota warnings
    }
  }

  private loadFromStorage(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed = JSON.parse(raw) as DriverCaseState;
      if (parsed && parsed.activeInput && parsed.lastResult) {
        this.state.set(parsed);
      }
    } catch {
      // Keep default state
    }
  }

  private parseDate(iso: string): Date {
    const parts = iso.split('-').map((p) => Number(p));
    if (parts.length === 3 && !Number.isNaN(parts[0])) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }
    return new Date();
  }

  private addDays(date: Date, days: number): Date {
    const copy = new Date(date.getTime());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  private addMonths(date: Date, months: number): Date {
    const copy = new Date(date.getTime());
    copy.setMonth(copy.getMonth() + months);
    return copy;
  }

  private formatDateIso(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
}
