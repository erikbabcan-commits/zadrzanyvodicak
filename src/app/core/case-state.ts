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
  SPECIALISTS_CATALOG,
  TimelineStep,
} from './legal-data';
import { FirebaseService } from './firebase.service';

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

  private activeUnsubscribers: Unsubscribe[] = [];
  private activeSyncedUid: string | null = null;

  private readonly defaultInput: CalculationInput = {
    reason: 'alcohol',
    alcoholValue: 0.35,
    alcoholUnit: 'permille',
    retentionDate: this.formatDateIso(new Date()),
    tempDrivingAllowed: false,
    imposedBanMonths: 12,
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
  readonly nextAction = computed(() => this.hasConfirmedCalculation()
    ? selectNextAction(this.state().timeline, this.state().reminders)
    : null);
  readonly lastResult = computed(() => this.state().lastResult);
  readonly timeline = computed(() => this.state().timeline);
  readonly reminders = computed(() => this.state().reminders);
  readonly savedDocuments = computed(() => this.state().savedDocuments);
  readonly inquiries = computed(() => this.state().inquiries);
  readonly serviceOrders = computed(() => this.state().serviceOrders);
  readonly secondStartChecklistDoneIds = computed(() => this.state().secondStartChecklistDoneIds);
  readonly isCloudSynced = computed(() => this.firebase.isAuthenticated());

  readonly completedTimelineCount = computed(
    () => this.state().timeline.filter((step) => step.status === 'done').length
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
    const decisionDeadlineDate = this.formatDateIso(this.addDays(retentionDateObj, 15));
    const tempDrivingExpiryDate = input.tempDrivingAllowed
      ? this.formatDateIso(this.addDays(retentionDateObj, 15))
      : null;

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
    let classificationTitle = 'Závažný dopravný priestupok v správnom konaní';
    let legalSection = '§ 70 ods. 1 zákona č. 8/2009 Z. z. a § 22 zákona o priestupkoch';
    let severityLevel: CalculationResult['severityLevel'] = 'medium';
    let fineRangeEur = '150 € – 800 €';
    let banRangeText = 'Zákaz činnosti do 3 rokov (zvyčajne 6 – 18 mesiacov)';
    let estimatedBanMonths = input.imposedBanMonths > 0 ? input.imposedBanMonths : 12;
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
      fineRangeEur = 'Len uhradenie uloženej blokovej pokuty (bez novej sankcie)';
      banRangeText = 'Bez zákazu činnosti (ak pokutu uhradíte v lehote)';
      estimatedBanMonths = 0;
      recommendedDocumentId = 'return_unpaid_fine_71';
      summaryAdvice =
        'Ak pokutu uloženú na mieste uhradíte do 15 dní a predložíte doklad o zaplatení príslušnému dopravnému inšpektorátu, vodičský preukaz vám bezodkladne vrátia bez správneho konania a bez skúšok.';
    } else if (input.reason === 'refusal' || (input.reason === 'alcohol' && (mgl >= 0.48 || permille >= 1.0))) {
      classification = 'trestny_cin';
      classificationTitle =
        input.reason === 'refusal'
          ? 'Podozrenie z prečinu ohrozenia pod vplyvom návykovej látky (odmietnutie vyšetrenia)'
          : `Podozrenie z prečinu ohrozenia pod vplyvom návykovej látky (${permille.toFixed(2)} ‰ / ${mgl.toFixed(2)} mg/l)`;
      legalSection = '§ 289 Trestného zákona č. 300/2005 Z. z. a § 70 zákona č. 8/2009 Z. z.';
      severityLevel = 'high';
      fineRangeEur = 'Peňažný trest alebo podmienečný trest odňatia slobody až na 1 rok';
      banRangeText = 'Zákaz činnosti 1 rok až 10 rokov (v praxi pri prvom skutku často 18 – 36 mesiacov)';
      estimatedBanMonths = input.imposedBanMonths > 0 ? input.imposedBanMonths : 24;
      requiresPsychEvaluation = true;
      requiresMedicalExam = true;
      requiresExpertCounseling = true;
      requiresDrivingSchoolRetest = estimatedBanMonths >= 24;
      requiresLawyerReview = true;
      recommendedDocumentId = 'appeal_retention_decision_70';
      summaryAdvice =
        'Pri hodnote od 0,48 mg/l (cca 1,00 ‰) alebo pri odmietnutí skúšky ide o trestné konanie. Dôrazne odporúčame konzultáciu s dopravným advokátom ešte pred výsluchom a povinné naplánovanie lekárskeho posúdenia a odborného poradenstva u dopravného psychológa.';
    } else if (input.reason === 'alcohol') {
      classification = 'priestupok';
      classificationTitle = `Dopravný priestupok — alkohol pod trestnou hranicou (${permille.toFixed(2)} ‰ / ${mgl.toFixed(2)} mg/l)`;
      legalSection = '§ 22 ods. 1 písm. e) zákona č. 372/1990 Zb. o priestupkoch';
      severityLevel = 'medium';
      fineRangeEur = '150 € – 800 € (v správnom konaní)';
      banRangeText = 'Zákaz činnosti do 3 rokov (orientačne 6 – 16 mesiacov podľa okolností)';
      estimatedBanMonths = input.imposedBanMonths > 0 ? input.imposedBanMonths : 12;
      requiresPsychEvaluation = true;
      requiresMedicalExam = true;
      requiresExpertCounseling = true;
      requiresDrivingSchoolRetest = input.repeatOffenseIn12Months || estimatedBanMonths >= 24;
      requiresLawyerReview = true;
      recommendedDocumentId = 'waiver_half_ban_14';
      summaryAdvice =
        'Ide o závažný priestupok riešený pred dopravným inšpektorátom. Pred vrátením vodičského preukazu bude potrebné preskúmanie zdravotnej a psychickej spôsobilosti a odborné poradenstvo. Po uplynutí polovice zákazu môžete požiadať o upustenie od zvyšku.';
    } else if (input.reason === 'serious_offense') {
      classification = 'priestupok';
      classificationTitle = 'Závažné porušenie pravidiel cestnej premávky (rýchlosť / nehoda / 3× závažný priestupok)';
      legalSection = '§ 70 ods. 1 písm. a) a § 91 ods. 3 zákona č. 8/2009 Z. z.';
      severityLevel = 'medium';
      fineRangeEur = '150 € – 800 € (pri dopravnej nehode až do 1 300 €)';
      banRangeText = 'Zákaz činnosti 6 mesiacov až 3 roky (pri nehode až 5 rokov)';
      estimatedBanMonths = input.imposedBanMonths > 0 ? input.imposedBanMonths : 8;
      requiresPsychEvaluation = input.repeatOffenseIn12Months;
      requiresMedicalExam = false;
      requiresExpertCounseling = input.repeatOffenseIn12Months;
      requiresDrivingSchoolRetest = input.repeatOffenseIn12Months || estimatedBanMonths >= 24;
      requiresLawyerReview = true;
      recommendedDocumentId = 'waiver_half_ban_14';
      summaryAdvice =
        'Dopravný inšpektorát vydá do 15 dní rozhodnutie o zadržaní. Ak ide o tri závažné priestupky počas 12 mesiacov, zákon vyžaduje doškoľovací kurz v autoškole, preskúmanie spôsobilosti a preskúšanie.';
    } else if (input.reason === 'medical_psych') {
      classification = 'administrativne_zadrzanie';
      classificationTitle = 'Zadržanie pri preskúmaní zdravotnej alebo psychickej spôsobilosti';
      legalSection = '§ 70 ods. 1 písm. c) a § 91 zákona č. 8/2009 Z. z.';
      severityLevel = 'medium';
      fineRangeEur = 'Bez pokuty (administratívne konanie o spôsobilosti)';
      banRangeText = 'Zadržanie trvá do preukázania zdravotnej a psychickej spôsobilosti';
      estimatedBanMonths = 2;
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
      legalSection = '§ 70 ods. 1 zákona č. 8/2009 Z. z. v spojení s Exekučným poriadkom';
      severityLevel = 'medium';
      fineRangeEur = 'Podľa výšky vymáhaného nedoplatku / výživného v exekúcii';
      banRangeText = 'Trvá do zrušenia exekučného príkazu súdnym exekútorom';
      estimatedBanMonths = 3;
      requiresPsychEvaluation = false;
      requiresMedicalExam = false;
      requiresExpertCounseling = false;
      requiresDrivingSchoolRetest = false;
      requiresLawyerReview = true;
      recommendedDocumentId = 'appeal_retention_decision_70';
      summaryAdvice =
        'Dopravný inšpektorát preukaz vráti až po doručení príkazu exekútora na vrátenie vodičského preukazu (po úhrade dlhu alebo uzatvorení schválenej splátkovej dohody s exekútorom).';
    }

    const halfBanDate =
      estimatedBanMonths > 0 && input.reason !== 'unpaid_fine' && input.reason !== 'medical_psych' && input.reason !== 'execution'
        ? this.formatDateIso(this.addMonths(retentionDateObj, Math.max(1, Math.round(estimatedBanMonths / 2))))
        : null;

    const costBreakdown: CostItem[] = [];
    if (input.reason === 'unpaid_fine') {
      costBreakdown.push({
        label: 'Úhrada uloženej blokovej pokuty',
        amountMin: 30,
        amountMax: 150,
        mandatory: true,
        note: 'Podľa sumy uvedenej na bloku na pokutu nezaplatenú na mieste',
      });
    }
    if (requiresMedicalExam) {
      costBreakdown.push({
        label: 'Lekárske vyšetrenie zdravotnej spôsobilosti (vrátane odberov)',
        amountMin: 40,
        amountMax: 90,
        mandatory: true,
        note: 'Posudkový lekár / psychiater podľa § 89 zákona o cestnej premávke',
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
        note: 'Teoretický test a praktická jazda',
      });
    }
    costBreakdown.push({
      label: 'Vzor podania alebo kompletná koordinácia na zadrzanyvodicak.sk',
      amountMin: 9,
      amountMax: 99,
      mandatory: false,
      note: 'Voliteľný generátor dokumentov (9–19 €) alebo Kompletný servis (49–99 €)',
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

  submitPartnerInquiry(inquiry: Omit<PartnerInquiry, 'id' | 'createdAt' | 'status'>): PartnerInquiry {
    const user = this.firebase.currentUser();
    const created: PartnerInquiry = {
      ...inquiry,
      id: 'inq-' + Date.now(),
      uid: user?.uid,
      createdAt: new Date().toISOString(),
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
      this.showNotification(
        `Kvalifikovaný dopyt pre ${created.specialistName} bol odoslaný do databázy Firestore.`
      );
    } else {
      this.showNotification(
        `Dopyt pre ${created.specialistName} bol uložený lokálne. Prihláste sa v Môj prípad pre odoslanie do cloudu.`
      );
    }
    return created;
  }

  submitServiceOrder(order: Omit<ServicePackageOrder, 'id' | 'createdAt' | 'status'>): ServicePackageOrder {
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
      this.showNotification(
        `Objednávka balíka „${created.packageName}“ bola zapísaná do produkčnej databázy.`
      );
    } else {
      this.showNotification(
        `Objednávka balíka „${created.packageName}“ bola uložená lokálne. Prihláste sa v Môj prípad pre jej synchronizáciu.`
      );
    }
    return created;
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

  findMatchedLawyers(region: string, requiresCriminalDefense: boolean) {
    const lawyers = SPECIALISTS_CATALOG.filter((s) => s.category === 'advokat');
    const exactRegion = lawyers.filter((l) => l.region === region);
    if (exactRegion.length > 0) {
      return exactRegion;
    }
    return requiresCriminalDefense ? lawyers.slice(0, 2) : lawyers;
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
          'Účet Google bol pripojený — váš prípad je teraz synchronizovaný vo Firebase Firestore.'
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
        legalBasis: '§ 70 ods. 2 / § 71 ods. 1 zákona č. 8/2009 Z. z.',
        dueDate: input.retentionDate,
        description: input.tempDrivingAllowed
          ? 'Policajt vydal potvrdenie s povolením dočasnej jazdy na území SR najviac na 15 dní.'
          : 'Potvrdenie bez povolenia ďalšej jazdy — od tohto momentu nesmiete viesť motorové vozidlo.',
        status: 'done',
      },
    ];

    if (input.reason === 'unpaid_fine') {
      steps.push(
        {
          id: 'step-2-fine',
          order: 2,
          title: 'Úhrada uloženej blokovej pokuty v 15-dňovej lehote',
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
          legalBasis: '§ 71 ods. 2 zákona č. 8/2009 Z. z.',
          dueDate: decisionDeadlineDate,
          description:
            'Predložte dopravnému inšpektorátu písomnú žiadosť spolu s dokladom o zaplatení pokuty.',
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
      title: 'Doručenie rozhodnutia o zadržaní vodičského preukazu',
      legalBasis: '§ 70 ods. 4 zákona č. 8/2009 Z. z.',
      dueDate: decisionDeadlineDate,
      description:
        'Dopravný inšpektorát spravidla do 15 dní vydá rozhodnutie o zadržaní. Od doručenia plynie 15-dňová lehota na prípadné odvolanie.',
      status: 'urgent',
      actionLink: '/dokumenty',
      actionLabel: 'Pripraviť odvolanie / kontrolu',
    });

    if (requiresMedical || requiresPsych) {
      const examDate = this.formatDateIso(
        this.addMonths(retentionDateObj, Math.max(1, Math.floor(estimatedBanMonths / 3)))
      );
      steps.push({
        id: 'step-3-exams',
        order: 3,
        title: 'Lekárske vyšetrenie a odborné poradenstvo u dopravného psychológa',
        legalBasis: '§ 89, § 90 a § 91 ods. 4 zákona č. 8/2009 Z. z.',
        dueDate: examDate,
        description:
          'Objednajte sa s predstihom 6–8 týždňov. Odborné poradenstvo prebieha vo viacerých sedeniach a je podmienkou vrátenia oprávnenia.',
        status: 'pending',
        actionLink: '/odbornici',
        actionLabel: 'Vyhľadať psychológa / lekára',
      });
    }

    if (halfBanDate) {
      steps.push({
        id: 'step-4-half',
        order: 4,
        title: 'Možnosť podať žiadosť o upustenie od výkonu zvyšku zákazu (1/2 trestu)',
        legalBasis: '§ 14 ods. 3 zákona o priestupkoch / § 69 TZ',
        dueDate: halfBanDate,
        description:
          'Najskôr po uplynutí polovice zákazu činnosti a zaplatení pokuty môžete požiadať o podmienečné upustenie od zvyšku zákazu.',
        status: 'pending',
        actionLink: '/dokumenty',
        actionLabel: 'Pripraviť žiadosť po 1/2 zákazu',
      });
    }

    const fullEndDate = this.formatDateIso(
      this.addMonths(retentionDateObj, Math.max(1, estimatedBanMonths))
    );
    steps.push({
      id: 'step-5-return',
      order: 5,
      title: requiresRetest
        ? 'Preskúšanie odbornej spôsobilosti a žiadosť o vrátenie vodičského preukazu'
        : 'Podanie žiadosti o vrátenie vodičského preukazu na dopravnom inšpektoráte',
      legalBasis: '§ 70 ods. 7 zákona č. 8/2009 Z. z.',
      dueDate: fullEndDate,
      description:
        'Priložte právoplatné rozhodnutie a kladné posudky o zdravotnej a psychickej spôsobilosti.',
      status: 'pending',
      actionLink: '/dokumenty',
      actionLabel:
        recommendedDocId === 'return_after_ban_70' ? 'Vygenerovať žiadosť o vrátenie' : 'Otvoriť generátor',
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
