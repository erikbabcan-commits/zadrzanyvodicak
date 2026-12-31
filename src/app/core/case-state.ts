import { inject, Injectable, PLATFORM_ID, signal, computed, DestroyRef, effect, untracked } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import type { Unsubscribe } from 'firebase/firestore';
import type { User } from 'firebase/auth';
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
  RetentionReason,
} from './legal-data';
import { CaseFields, caseFields, CloudPendingService, mergeCase, PendingRecord, same } from './cloud-pending.service';
import { FirebaseService } from './firebase.service';
import { OutboxService, submissionKind, SubmissionRecord } from './outbox.service';
import { withInquiryConsent } from './submission-mail';

const STORAGE_KEY = 'zadrzanyvodicak_case_state_v1';
/** Čakanie pred ďalším pokusom o načítanie z účtu. Posledná hodnota sa opakuje. */
const RETRY_DELAYS_MS = [5_000, 15_000, 60_000];
/** Po takomto čase bez potvrdenia povieme, že dokument je zatiaľ iba v zariadení. */
const CONFIRM_WITHIN_MS = 8_000;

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
  private readonly pending = inject(CloudPendingService);
  /** Do účtu sa zapisuje až po jeho načítaní, inak by ho prepísali staršie údaje zo zariadenia. */
  private cloudReady = false;
  /** Zvýši sa pri každom novom načítaní a odhlásení. Staršie rozbehnuté kroky sa podľa neho ukončia. */
  private syncRun = 0;
  private retryTimer: ReturnType<typeof setTimeout> | null = null;
  private failedAttempts = 0;
  /** Podoba prípadu pred zmenami, ktoré ešte nie sú v účte. */
  private lastCloudCase: CaseFields | null = null;
  private readonly sending = new Map<string, Promise<boolean>>();
  private readonly deletedDocuments = new Set<string>();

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

  /** Iba dôvod zadržania. Nameranú hodnotu alkoholu smie do kalkulačky zadať len vodič. */
  readonly preselectedReason = signal<RetentionReason | null>(null);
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
  readonly hasUnsentChanges = computed(() => {
    const user = this.firebase.currentUser();
    return user !== null && !this.pending.isEmpty(user.uid);
  });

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
        const uid = user?.uid ?? null;
        if (this.activeSyncedUid === uid) {
          return;
        }
        this.activeSyncedUid = uid;
        this.failedAttempts = 0;
        this.lastCloudCase = null;
        untracked(() => {
          if (user) {
            void this.activateCloudSync(user);
          } else {
            this.stopCloudSync();
          }
        });
      });

      const onOnline = () => this.resumeCloudSync();
      window.addEventListener('online', onOnline);
      inject(DestroyRef).onDestroy(() => {
        window.removeEventListener('online', onOnline);
        this.stopCloudSync();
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

    const measuredValue = permille > 0 ? ` (${permille.toFixed(2)} ‰ / cca ${mgl.toFixed(2)} mg/l)` : '';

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
        : `Alkohol za volantom — právne posúdenie závisí od okolností${measuredValue}`;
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
    } else if (input.reason === 'drugs') {
      classification = 'nejasna';
      classificationTitle = 'Návykové látky — právne posúdenie závisí od okolností';
      legalSection = '§ 70 a § 91 ods. 4 zákona č. 8/2009 Z. z. · § 289 Trestného zákona';
      severityLevel = 'high';
      requiresLawyerReview = true;
      recommendedDocumentId = 'appeal_retention_decision_70';
      summaryAdvice =
        'Možný priestupok aj trestný čin sa posudzujú podľa výsledku vyšetrenia a okolností prípadu. Pri dôvodnom podozrení zákon upravuje preskúmanie psychiatrom; ktoré povinnosti máte a dokedy, si overte v doručenom rozhodnutí.';
    } else if (input.reason === 'rehab_program') {
      classification = 'administrativne_zadrzanie';
      classificationTitle = 'Rehabilitačný program, doškoľovací kurz alebo preskúšanie';
      legalSection = '§ 70 ods. 1 písm. c) a § 91 zákona č. 8/2009 Z. z.';
      requiresLawyerReview = true;
      recommendedDocumentId = 'return_after_ban_70';
      summaryAdvice =
        'Pri opakovaných závažných porušeniach alebo pochybnosti o spôsobilosti môže orgán Policajného zboru rozhodnúť o rehabilitačnom programe, doškoľovacom kurze alebo preskúšaní. Čo presne a dokedy máte splniť, určuje vaše rozhodnutie.';
    } else if (input.reason === 'tax_debt') {
      classification = 'administrativne_zadrzanie';
      classificationTitle = 'Zadržanie vodičského preukazu pre daňový nedoplatok';
      legalSection = '§ 70 ods. 10 a 11 zákona č. 8/2009 Z. z. · § 148a Daňového poriadku';
      fineRangeEur = 'Podľa výšky daňového nedoplatku a nákladov exekúcie';
      banRangeText = 'Postup závisí od daňového exekučného príkazu';
      estimatedBanMonths = 0;
      requiresLawyerReview = true;
      recommendedDocumentId = 'appeal_retention_decision_70';
      summaryAdvice =
        'Postup riešte so správcom dane, ktorý príkaz vydal. Ak je váš príjem priamo podmienený držbou vodičského preukazu, upozornite na to správcu dane a podmienky si overte s odborníkom.';
    } else if (input.reason === 'existing_ban') {
      classification = 'nejasna';
      classificationTitle = 'Existujúci zákaz, ochranné liečenie alebo neplatný preukaz';
      legalSection = '§ 70 ods. 1 písm. b), d) a e) zákona č. 8/2009 Z. z.';
      requiresLawyerReview = true;
      recommendedDocumentId = 'return_after_ban_70';
      summaryAdvice =
        'Postup závisí od toho, či ide o uložený zákaz, súdom uložené ochranné liečenie alebo neplatný preukaz. Počas zákazu nesmiete viesť motorové vozidlo. Podmienky vrátenia si overte podľa rozhodnutia.';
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

    // Rozpätia sú najnižšia a najvyššia cena z vybraných verejných cenníkov (31. 12. 2026), nie trhové rozpätie.
    const costBreakdown: CostItem[] = [];
    if (requiresMedicalExam) {
      costBreakdown.push({
        label: 'Lekárske vyšetrenie zdravotnej spôsobilosti',
        amountMin: 30,
        amountMax: 40,
        mandatory: true,
        note: 'Vybrané cenníky všeobecných lekárov, december 2026. Rozsah a konečnú cenu určí lekár.',
      });
    }
    if (input.reason === 'alcohol' || input.reason === 'refusal') {
      costBreakdown.push({
        label: 'Preskúmanie psychiatrom vo vzťahu k závislosti',
        amountMin: 50,
        amountMax: 150,
        mandatory: true,
        note: 'Vybrané cenníky psychiatrov, december 2026. Prípadné odbery sa môžu platiť osobitne.',
      });
    }
    if (requiresPsychEvaluation) {
      costBreakdown.push({
        label: 'Preskúmanie psychickej spôsobilosti (psychotesty)',
        amountMin: 90,
        amountMax: 123,
        mandatory: true,
        note: 'Vybrané cenníky dopravných psychológov pri vyšetrení nariadenom políciou, december 2026',
      });
    }
    if (requiresExpertCounseling) {
      costBreakdown.push({
        label: 'Odborné poradenstvo pre vodičov u dopravného psychológa',
        amountMin: 220,
        amountMax: 332,
        mandatory: true,
        note: 'Viacero sedení v zákonných rozostupoch podľa § 91 ods. 4. Vybrané cenníky, december 2026.',
      });
    }
    if (requiresDrivingSchoolRetest) {
      costBreakdown.push({
        label: 'Preskúšanie v autoškole (skupina B)',
        amountMin: 60,
        amountMax: 300,
        mandatory: true,
        note: 'Vybrané cenníky autoškôl, december 2026. Rozsah závisí od rozhodnutia; správny poplatok a kurz sa platia osobitne.',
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
    this.showNotification('Výpočet a harmonogram lehôt boli uložené do sekcie Môj prípad.');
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

    this.showNotification(`Dokument „${doc.title}“ bol uložený do archívu v Môj prípad.`);
    const user = this.firebase.currentUser();
    if (user) {
      this.deletedDocuments.delete(doc.id);
      void this.confirmDocument(doc.title, this.storeInAccount(user, { type: 'document', item: doc }));
    }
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
      this.deletedDocuments.add(docId);
      this.pending.remove(user.uid, docId);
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
      void this.storeInAccount(user, { type: 'inquiry', item: created });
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
      void this.storeInAccount(user, { type: 'order', item: created });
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
      this.pending.clear();
    }
    if (this.cloudReady) {
      this.syncCaseToCloud();
    } else {
      // Prípad v účte sme nevideli, preto vymazanie zariadenia nesmie vymazať aj ten.
      this.lastCloudCase = caseFields(fresh);
    }
    this.showNotification('Lokálne údaje z prehliadača boli vymazané a prípad bol resetovaný.');
  }

  private async activateCloudSync(user: User): Promise<void> {
    this.stopCloudSync();
    const run = this.syncRun;
    const isCurrent = () => run === this.syncRun;
    this.cloudSyncing.set(true);
    // Staršia verzia stránky vlastníka nezapisovala, účet je však uvedený pri dopytoch a objednávkach.
    const owner =
      this.pending.owner() ?? [...this.inquiries(), ...this.serviceOrders()].find((record) => record.uid)?.uid;
    const belongsToOther = owner !== undefined && owner !== user.uid;
    if (belongsToOther) {
      this.openEmptyDevice(user);
    }
    this.lastCloudCase ??= caseFields(this.state());
    try {
      const cloud = await this.firebase.getUserCaseOnce(user.uid);
      if (!isCurrent()) {
        return;
      }
      if (cloud) {
        this.applyCloudCase(user, cloud);
      } else {
        await this.fillNewAccount(user, belongsToOther);
        if (!isCurrent()) {
          return;
        }
      }
      this.pending.setOwner(user.uid);
      this.cloudReady = true;
      this.subscribeToAccount(user);
      if (this.pending.caseChange(user.uid)) {
        void this.saveCase(user);
      }
      this.sendPendingRecords(user);
    } catch (error) {
      if (isCurrent()) {
        this.scheduleRetry(user, error);
      }
    } finally {
      if (isCurrent()) {
        this.cloudSyncing.set(false);
      }
    }
  }

  /** V zariadení sú údaje iného účtu. Do tohto nepatria, ostane z nich len to, čo sem ešte nebolo odoslané. */
  private openEmptyDevice(user: User): void {
    const { uid } = user;
    const change = this.pending.caseChange(uid);
    this.state.set({
      ...this.createInitialState(),
      ...change?.local,
      savedDocuments: this.unsentDocuments(uid),
      inquiries: this.unsentInquiries(uid),
      serviceOrders: this.unsentOrders(uid),
    });
    this.saveToStorage();
    this.pending.setOwner(uid);
  }

  /** Prvé prihlásenie: do prázdneho účtu sa prenesie to, čo je v zariadení. */
  private async fillNewAccount(user: User, belongedToOther: boolean): Promise<void> {
    const local = this.state();
    await this.firebase.ensureAndSaveUserCase(user, local);
    this.lastCloudCase = caseFields(local);
    const records: PendingRecord[] = [
      ...local.savedDocuments.map((item) => ({ type: 'document' as const, item })),
      ...local.inquiries.map((item) => ({ type: 'inquiry' as const, item })),
      ...local.serviceOrders.map((item) => ({ type: 'order' as const, item })),
    ];
    for (const record of records.reverse()) {
      this.pending.add(user.uid, record);
    }
    this.showNotification(
      belongedToOther
        ? 'Účet Google bol pripojený. Údaje iného účtu z tohto zariadenia sme doň nepreniesli.'
        : 'Účet Google bol pripojený — váš prípad je teraz uložený vo vašom účte.'
    );
  }

  private subscribeToAccount(user: User): void {
    const { uid } = user;
    const run = this.syncRun;
    const onError = (error: unknown) => {
      if (run === this.syncRun) {
        this.scheduleRetry(user, error);
      }
    };
    this.activeUnsubscribers = [
      this.firebase.subscribeUserCase(uid, (partial) => {
        if (partial) {
          this.applyCloudCase(user, partial);
        }
      }, onError),
      this.firebase.subscribeUserDocuments(uid, (items) => {
        this.replaceRecords({ savedDocuments: this.withUnsent(items, this.unsentDocuments(uid)) });
      }, onError),
      this.firebase.subscribeUserInquiries(uid, (items) => {
        this.replaceRecords({ inquiries: this.withUnsent(items, this.unsentInquiries(uid)) });
      }, onError),
      this.firebase.subscribeUserServiceOrders(uid, (items) => {
        this.replaceRecords({ serviceOrders: this.withUnsent(items, this.unsentOrders(uid)) });
      }, onError),
    ];
  }

  private unsentDocuments(uid: string): SavedDocument[] {
    return this.pending.records(uid).flatMap((record) => (record.type === 'document' ? [record.item] : []));
  }

  private unsentInquiries(uid: string): PartnerInquiry[] {
    return this.pending.records(uid).flatMap((record) => (record.type === 'inquiry' ? [record.item] : []));
  }

  private unsentOrders(uid: string): ServicePackageOrder[] {
    return this.pending.records(uid).flatMap((record) => (record.type === 'order' ? [record.item] : []));
  }

  private withUnsent<T extends { id: string; createdAt: string }>(cloud: T[], unsent: T[]): T[] {
    return [...unsent, ...cloud.filter((item) => !unsent.some((mine) => mine.id === item.id))].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
  }

  private replaceRecords(
    records: Partial<Pick<DriverCaseState, 'savedDocuments' | 'inquiries' | 'serviceOrders'>>
  ): void {
    this.state.update((prev) => ({ ...prev, ...records }));
    this.saveToStorage();
  }

  /** Ukáže prípad z účtu. Zmeny zo zariadenia, ktoré v ňom ešte nie sú, ostanú zachované. */
  private applyCloudCase(user: User, partial: Partial<DriverCaseState>): void {
    if (!partial.activeInput || !partial.lastResult) {
      return;
    }
    const cloud: CaseFields = {
      activeInput: partial.activeInput,
      lastResult: partial.lastResult,
      timeline: partial.timeline ?? [],
      reminders: partial.reminders ?? [],
      secondStartChecklistDoneIds: partial.secondStartChecklistDoneIds ?? [],
    };
    const change = this.pending.caseChange(user.uid);
    const shown = change ? mergeCase(cloud, change) : cloud;
    if (change) {
      // `base` sa nemení: databázová knižnica hlási aj vlastný zápis, ktorý ešte neodišiel zo zariadenia.
      this.pending.setCaseChange(user.uid, { base: change.base, local: shown });
    } else {
      this.lastCloudCase = cloud;
    }
    this.state.update((prev) => ({ ...prev, ...shown, updatedAt: partial.updatedAt ?? prev.updatedAt }));
    this.saveToStorage();
  }

  private scheduleRetry(user: User, error: unknown): void {
    if (this.retryTimer !== null) {
      return;
    }
    const attempt = this.failedAttempts++;
    // Odmietnutý prístup čakanie nevyrieši, výpadok spojenia áno.
    if ((error as { code?: unknown } | null)?.code === 'permission-denied' && attempt >= RETRY_DELAYS_MS.length) {
      return;
    }
    this.retryTimer = setTimeout(() => {
      this.retryTimer = null;
      void this.activateCloudSync(user);
    }, RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)]);
  }

  private resumeCloudSync(): void {
    const user = this.firebase.currentUser();
    if (!user || this.activeSyncedUid !== user.uid) {
      return;
    }
    if (!this.cloudReady || this.retryTimer !== null) {
      this.failedAttempts = 0;
      void this.activateCloudSync(user);
      return;
    }
    if (this.pending.caseChange(user.uid)) {
      void this.saveCase(user);
    }
    this.sendPendingRecords(user);
  }

  private stopCloudSync(): void {
    this.syncRun += 1;
    this.cloudReady = false;
    this.cloudSyncing.set(false);
    if (this.retryTimer !== null) {
      clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
    for (const unsub of this.activeUnsubscribers) {
      unsub();
    }
    this.activeUnsubscribers = [];
  }

  /** Volá sa po každej zmene prípadu. Zmena ostáva zapísaná v zariadení, kým ju účet nepotvrdí. */
  private syncCaseToCloud(): void {
    const user = this.firebase.currentUser();
    if (!user) {
      return;
    }
    const local = caseFields(this.state());
    const base = this.pending.caseChange(user.uid)?.base ?? this.lastCloudCase ?? local;
    this.pending.setOwner(user.uid);
    this.pending.setCaseChange(user.uid, { base, local });
    if (this.cloudReady) {
      void this.saveCase(user);
    }
  }

  private async saveCase(user: User): Promise<void> {
    const run = this.syncRun;
    const sent = caseFields(this.state());
    try {
      await this.firebase.ensureAndSaveUserCase(user, this.state());
    } catch {
      // Zmena ostáva medzi neodoslanými.
      return;
    }
    const change = this.pending.caseChange(user.uid);
    if (change && same(change.local, sent)) {
      this.pending.setCaseChange(user.uid, undefined);
      if (run === this.syncRun) {
        this.lastCloudCase = sent;
      }
    }
  }

  /** Vráti true, až keď je záznam v účte. Dovtedy ho drží medzi neodoslanými. */
  private storeInAccount(user: User, record: PendingRecord): Promise<boolean> {
    this.pending.setOwner(user.uid);
    this.pending.add(user.uid, record);
    return this.cloudReady ? this.sendRecord(user, record.item.id) : Promise.resolve(false);
  }

  private sendPendingRecords(user: User): void {
    for (const { item } of this.pending.records(user.uid)) {
      void this.sendRecord(user, item.id);
    }
  }

  /** Jeden záznam sa naraz odosiela iba raz. Novšia podoba sa odošle hneď po staršej. */
  private sendRecord(user: User, id: string): Promise<boolean> {
    const key = `${user.uid}:${id}`;
    const running = this.sending.get(key);
    if (running) {
      return running;
    }
    const job = this.writeUntilStored(user, id).finally(() => this.sending.delete(key));
    this.sending.set(key, job);
    return job;
  }

  private async writeUntilStored(user: User, id: string): Promise<boolean> {
    try {
      for (let record = this.pending.find(user.uid, id); record; record = this.pending.find(user.uid, id)) {
        await this.writeRecord(user, record);
        if (same(this.pending.find(user.uid, id), record)) {
          this.pending.remove(user.uid, id);
        }
      }
      if (this.deletedDocuments.has(id)) {
        // Vymazaný, kým sa ešte odosielal.
        await this.firebase.deleteUserDocument(user.uid, id);
      }
      return true;
    } catch {
      return false;
    }
  }

  private writeRecord(user: User, record: PendingRecord): Promise<void> {
    switch (record.type) {
      case 'document':
        return this.firebase.saveUserDocument(user, record.item, this.state());
      case 'inquiry':
        return this.firebase.createPartnerInquiry(user, record.item);
      case 'order':
        return this.firebase.createServiceOrder(user, record.item);
    }
  }

  private async confirmDocument(title: string, stored: Promise<boolean>): Promise<void> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<false>((resolve) => {
      timer = setTimeout(() => resolve(false), CONFIRM_WITHIN_MS);
    });
    const confirmed = await Promise.race([stored, late]);
    clearTimeout(timer);
    this.showNotification(
      confirmed
        ? `Dokument „${title}“ bol uložený a zosynchronizovaný vo vašom účte.`
        : `Dokument „${title}“ je uložený v zariadení. Do účtu ho odošleme po obnovení spojenia.`
    );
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

    const isDebt = input.reason === 'execution' || input.reason === 'tax_debt';
    // Pri § 70 ods. 1 písm. b) až e) sa rozhodnutie o zadržaní nevydáva (ods. 7), pri exekúcii rozhoduje príkaz.
    // Odvolanie proti rozhodnutiu o zadržaní tu preto neponúkame.
    const withoutAppeal = isDebt || input.reason === 'rehab_program' || input.reason === 'existing_ban';

    steps.push({
      id: 'step-2-decision',
      order: 2,
      title: isDebt ? 'Overenie exekučného príkazu a ďalšieho postupu' : 'Overenie ďalšieho postupu po zadržaní',
      legalBasis: '§ 70 zákona č. 8/2009 Z. z.',
      dueDate: decisionDeadlineDate,
      description:
        isDebt
          ? 'Postup riešte s príslušným exekútorom alebo správcom dane; vzor odvolania proti rozhodnutiu o zadržaní nemusí byť vhodný.'
          : 'Pri niektorých dôvodoch zadržania sa rozhodnutie o zadržaní nevydáva. Ak rozhodnutie dostanete, riaďte sa jeho poučením a lehotu na opravný prostriedok overte podľa dátumu doručenia.',
      status: 'urgent',
      actionLink: withoutAppeal ? '/odbornici' : '/dokumenty',
      actionLabel: withoutAppeal ? 'Vyhľadať odborníka' : 'Pripraviť odvolanie / kontrolu',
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

    if (input.reason !== 'medical_psych' && input.reason !== 'rehab_program' && !isDebt) {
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
      title: isDebt
        ? 'Overenie vrátenia preukazu po exekúcii'
        : requiresRetest
          ? 'Overenie preskúšania a vrátenia vodičského preukazu'
          : 'Overenie postupu vrátenia vodičského preukazu',
      legalBasis: '§ 70 a § 91 až 92 zákona č. 8/2009 Z. z.',
      dueDate: fullEndDate,
      description:
        'Podmienky vrátenia a požadované prílohy overte podľa rozhodnutia a u príslušného orgánu.',
      status: 'pending',
      actionLink: isDebt ? '/odbornici' : '/dokumenty',
      actionLabel: isDebt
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
