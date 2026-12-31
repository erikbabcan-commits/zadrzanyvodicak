export type RetentionReason =
  | 'alcohol'
  | 'refusal'
  | 'unpaid_fine'
  | 'serious_offense'
  | 'medical_psych'
  | 'execution'
  | 'drugs'
  | 'rehab_program'
  | 'tax_debt'
  | 'existing_ban';

/** Názvy dôvodov v kalkulačke. Nový dôvod bez názvu neprejde kontrolou typov. */
export const RETENTION_REASON_LABELS: Record<RetentionReason, string> = {
  alcohol: 'Alkohol za volantom (dychová skúška / krv)',
  refusal: 'Odmietnutie dychovej skúšky alebo lekárskeho vyšetrenia',
  drugs: 'Drogy alebo iné návykové látky',
  serious_offense: 'Prekročenie rýchlosti, dopravná nehoda alebo iný závažný priestupok',
  unpaid_fine: 'Nezaplatená bloková pokuta na mieste (§ 71)',
  rehab_program: 'Opakované porušenia, rehabilitačný program alebo preskúšanie',
  medical_psych: 'Preskúmanie zdravotnej alebo psychickej spôsobilosti',
  execution: 'Exekučný príkaz na zadržanie vodičského preukazu',
  tax_debt: 'Daňový nedoplatok (príkaz správcu dane)',
  existing_ban: 'Existujúci zákaz, ochranné liečenie alebo neplatný preukaz',
};

export interface RetentionReasonGroup {
  id: 'roadside' | 'obligations';
  label: string;
  reasons: readonly RetentionReason[];
}

export const RETENTION_REASON_GROUPS: readonly RetentionReasonGroup[] = [
  {
    id: 'roadside',
    label: 'Dopravná kontrola na mieste',
    reasons: ['alcohol', 'refusal', 'drugs', 'serious_offense'],
  },
  {
    id: 'obligations',
    label: 'Pokuty, spôsobilosť a dlhy',
    reasons: ['unpaid_fine', 'rehab_program', 'medical_psych', 'execution', 'tax_debt', 'existing_ban'],
  },
];

export interface RetentionCategory {
  id: string;
  group: RetentionReasonGroup['id'];
  title: string;
  note: string;
  /** Doplnková ikona Material Icons, význam nesie text. */
  icon: string;
  /** Pri viacerých možnostiach si vodič vyberie presný dôvod priamo na karte. */
  choices: readonly { reason: RetentionReason; label: string }[];
}

export const RETENTION_CATEGORIES: readonly RetentionCategory[] = [
  {
    id: 'alcohol_low',
    group: 'roadside',
    title: 'Alkohol do 1,00\u00a0‰ (pod 0,48\u00a0mg/l)',
    icon: 'local_bar',
    note: 'Možné správne alebo trestné konanie · závisí od okolností',
    choices: [{ reason: 'alcohol', label: 'Alkohol' }],
  },
  {
    id: 'alcohol_high_refusal',
    group: 'roadside',
    title: 'Vyššia hodnota alkoholu alebo odmietnutie skúšky',
    icon: 'no_drinks',
    note: 'Možné trestnoprávne riziko · Individuálne posúdenie podľa § 289',
    choices: [
      { reason: 'alcohol', label: 'Vyššia hodnota' },
      { reason: 'refusal', label: 'Odmietnutie skúšky' },
    ],
  },
  {
    id: 'drugs',
    group: 'roadside',
    title: 'Drogy alebo iné návykové látky',
    icon: 'medication',
    note: 'Posudzuje sa individuálne podľa vyšetrenia a okolností',
    choices: [{ reason: 'drugs', label: 'Drogy' }],
  },
  {
    id: 'serious_offense',
    group: 'roadside',
    title: 'Rýchlosť, nehoda alebo iný závažný priestupok',
    icon: 'speed',
    note: 'Postup závisí od dôvodu zadržania a rozhodnutia',
    choices: [{ reason: 'serious_offense', label: 'Závažný priestupok' }],
  },
  {
    id: 'unpaid_fine',
    group: 'obligations',
    title: 'Nezaplatená bloková pokuta na mieste (§\u00a071)',
    icon: 'receipt_long',
    note: 'Lehotu úhrady a spôsob vrátenia si overte podľa dokladov',
    choices: [{ reason: 'unpaid_fine', label: 'Pokuta' }],
  },
  {
    id: 'rehab_program',
    group: 'obligations',
    title: 'Opakované porušenia, program alebo preskúšanie',
    icon: 'school',
    note: 'Povinnosti a termíny určuje rozhodnutie podľa § 91',
    choices: [
      { reason: 'rehab_program', label: 'Program alebo preskúšanie' },
      { reason: 'medical_psych', label: 'Lekár alebo psychológ' },
    ],
  },
  {
    id: 'execution',
    group: 'obligations',
    title: 'Exekúcia alebo daňový nedoplatok',
    icon: 'gavel',
    note: 'Postup závisí od toho, kto príkaz vydal',
    choices: [
      { reason: 'execution', label: 'Exekúcia' },
      { reason: 'tax_debt', label: 'Daňový nedoplatok' },
    ],
  },
  {
    id: 'existing_ban',
    group: 'obligations',
    title: 'Existujúci zákaz, liečenie alebo neplatný preukaz',
    icon: 'block',
    note: 'Postup závisí od rozhodnutia a stavu preukazu',
    choices: [{ reason: 'existing_ban', label: 'Existujúci zákaz' }],
  },
];

export type AlcoholUnit = 'permille' | 'mgl';

export type SlovakRegion =
  | 'Bratislavský kraj'
  | 'Trnavský kraj'
  | 'Trenčiansky kraj'
  | 'Nitriansky kraj'
  | 'Žilinský kraj'
  | 'Banskobystrický kraj'
  | 'Prešovský kraj'
  | 'Košický kraj';

export interface CalculationInput {
  reason: RetentionReason;
  confirmedCalculation?: boolean;
  alcoholValue: number; // e.g., 0.35 permille or mg/l
  alcoholUnit: AlcoholUnit;
  retentionDate: string; // YYYY-MM-DD
  tempDrivingAllowed: boolean; // up to 15 days on confirmation
  imposedBanMonths: number; // 0 if not yet imposed
  repeatOffenseIn12Months: boolean;
  region: SlovakRegion;
}

export interface CostItem {
  label: string;
  amountMin: number;
  amountMax: number;
  mandatory: boolean;
  note: string;
}

export interface TimelineStep {
  id: string;
  order: number;
  title: string;
  legalBasis: string;
  dueDate: string; // YYYY-MM-DD or descriptive
  description: string;
  status: 'pending' | 'done' | 'urgent';
  actionLink?: string;
  actionLabel?: string;
}

export interface CalculationResult {
  classification: 'priestupok' | 'trestny_cin' | 'nejasna' | 'administrativne_zadrzanie';
  classificationTitle: string;
  legalSection: string;
  severityLevel: 'low' | 'medium' | 'high';
  fineRangeEur: string;
  banRangeText: string;
  estimatedBanMonths: number;
  halfBanDate: string | null;
  decisionDeadlineDate: string;
  tempDrivingExpiryDate: string | null;
  requiresPsychEvaluation: boolean;
  requiresMedicalExam: boolean;
  requiresExpertCounseling: boolean;
  requiresDrivingSchoolRetest: boolean;
  requiresLawyerReview: boolean;
  recommendedDocumentId: DocumentTemplateId;
  summaryAdvice: string;
  costBreakdown: CostItem[];
  totalEstimatedMinEur: number;
  totalEstimatedMaxEur: number;
  generatedTimeline: TimelineStep[];
}

export type DocumentTemplateId =
  | 'return_unpaid_fine_71'
  | 'return_after_ban_70'
  | 'waiver_half_ban_14'
  | 'appeal_retention_decision_70';

export interface DocumentTemplateMeta {
  id: DocumentTemplateId;
  title: string;
  legalBasis: string;
  priceEur: number;
  categoryLabel: 'Všeobecný administratívny vzor' | 'Podanie s odporúčanou kontrolou advokáta';
  requiresLawyerWarning: boolean;
  shortDescription: string;
  whenToUse: string;
  attachmentsRequired: string[];
}

export interface SavedDocument {
  id: string;
  templateId: DocumentTemplateId;
  title: string;
  priceEur: number;
  requiresLawyerReview: boolean;
  lawyerReviewRequested: boolean;
  createdAt: string;
  formValues: {
    fullName: string;
    birthDate: string;
    address: string;
    phone: string;
    email: string;
    authorityName: string;
    authorityAddress: string;
    caseNumber: string;
    retentionDate: string;
    licenseNumber: string;
    reasonSummary: string;
    customArguments: string;
    placeAndDate: string;
  };
  renderedText: string;
}

export type SpecialistCategory =
  | 'advokat'
  | 'psycholog'
  | 'lekar'
  | 'autoskola';

/** Predplatné profilu: 0 € / 49 € / 99 € mesačne. Určuje odznak, zvýraznenie a poradie v kraji. */
export type SpecialistPlan = 'zakladny' | 'overeny' | 'lider';

export interface SpecialistProfile {
  id: string;
  plan: SpecialistPlan;
  name: string;
  category: SpecialistCategory;
  categoryLabel: string;
  region: SlovakRegion;
  city: string;
  specialization: string;
  experienceYears: number;
  responseHours: number;
  priceIndication: string;
  lowIncomeFriendly: boolean;
  lowIncomeNote?: string;
  verifiedBarOrChamberId: string;
  phone: string;
  email: string;
  highlights: string[];
}

export type InquiryStatus =
  | 'Odoslaný kvalifikovaný dopyt'
  | 'V riešení'
  | 'Priradený partnerovi'
  | 'Vybavený';

export interface PartnerInquiry {
  id: string;
  uid?: string;
  createdAt: string;
  specialistId?: string;
  specialistName: string;
  category: SpecialistCategory;
  region: SlovakRegion;
  caseClassification: string;
  urgency: 'standard' | 'urgent_48h' | 'criminal_defense';
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  message: string;
  status: InquiryStatus;
}

export type ServiceOrderStatus =
  | 'Evidovaná objednávka'
  | 'V riešení'
  | 'Čaká na podklady'
  | 'Dokončená';

export interface ServicePackageOrder {
  id: string;
  uid?: string;
  createdAt: string;
  packageId: 'basic_49' | 'complete_99';
  packageName: string;
  basePriceEur: number;
  addLawyerAppealReview: boolean;
  totalPriceEur: number;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  region: SlovakRegion;
  caseSummary: string;
  status: ServiceOrderStatus;
}

export interface CaseReminder {
  id: string;
  title: string;
  dueDate: string;
  note: string;
  completed: boolean;
}

export interface DriverCaseState {
  activeInput: CalculationInput;
  lastResult: CalculationResult;
  timeline: TimelineStep[];
  reminders: CaseReminder[];
  savedDocuments: SavedDocument[];
  inquiries: PartnerInquiry[];
  serviceOrders: ServicePackageOrder[];
  secondStartChecklistDoneIds: string[];
  updatedAt: string;
}

export const SLOVAK_REGIONS: SlovakRegion[] = [
  'Bratislavský kraj',
  'Trnavský kraj',
  'Trenčiansky kraj',
  'Nitriansky kraj',
  'Žilinský kraj',
  'Banskobystrický kraj',
  'Prešovský kraj',
  'Košický kraj',
];

export const DOCUMENT_TEMPLATES: DocumentTemplateMeta[] = [
  {
    id: 'return_unpaid_fine_71',
    title: 'Žiadosť o vrátenie vodičského preukazu po zaplatení blokovej pokuty',
    legalBasis: '§ 71 ods. 2 a 4 až 8 zákona č. 8/2009 Z. z. o cestnej premávke',
    priceEur: 9,
    categoryLabel: 'Všeobecný administratívny vzor',
    requiresLawyerWarning: false,
    shortDescription:
      'Formálna žiadosť adresovaná dopravnému inšpektorátu po úhrade pokuty uloženej na mieste, ktorú vodič pri kontrole nemohol zaplatiť.',
    whenToUse:
      'Ak vám policajt zadržal vodičský preukaz výlučne z dôvodu, že ste boli ochotní pokutu zaplatiť, ale nemali ste pri sebe hotovosť alebo platobnú kartu.',
    attachmentsRequired: [
      'Potvrdenie o zadržaní vodičského preukazu',
      'Originál alebo potvrdenie o úhrade blokovej pokuty (poštový poukaz / bankový výpis)',
    ],
  },
  {
    id: 'return_after_ban_70',
    title: 'Žiadosť o vrátenie vodičského preukazu po uplynutí zákazu činnosti',
    legalBasis: '§ 70 a § 91 až 92 zákona č. 8/2009 Z. z. o cestnej premávke',
    priceEur: 12,
    categoryLabel: 'Všeobecný administratívny vzor',
    requiresLawyerWarning: false,
    shortDescription:
      'Kompletná žiadosť o vydanie zadržaného vodičského preukazu po vykonaní trestu alebo sankcie zákazu činnosti viesť motorové vozidlá.',
    whenToUse:
      'Po riadnom uplynutí celej doby zákazu činnosti alebo po právoplatnosti uznesenia o upustení od výkonu zvyšku zákazu činnosti.',
    attachmentsRequired: [
      'Právoplatné rozhodnutie o uložení zákazu činnosti (alebo uznesenie o podmienečnom upustení)',
      'Doklad o preskúmaní zdravotnej spôsobilosti (ak bolo nariadené)',
      'Doklad o preskúmaní psychickej spôsobilosti u dopravného psychológa (ak bolo nariadené)',
      'Doklad o absolvovaní odborného poradenstva / preskúšania odbornej spôsobilosti (ak zákon vyžaduje)',
    ],
  },
  {
    id: 'waiver_half_ban_14',
    title: 'Žiadosť o upustenie od výkonu zvyšku zákazu činnosti (po uplynutí 1/2 trestu)',
    legalBasis: '§ 14 ods. 3 zákona č. 372/1990 Zb. o priestupkoch / § 69 Trestného zákona',
    priceEur: 15,
    categoryLabel: 'Podanie s odporúčanou kontrolou advokáta',
    requiresLawyerWarning: true,
    shortDescription:
      'Vzor žiadosti o upustenie od zvyšku zákazu činnosti. V trestnej veci ide o podmienečné upustenie; podmienky a výnimky závisia od druhu konania.',
    whenToUse:
      'Možnosť podania a príslušné podmienky si overte podľa rozhodnutia, druhu konania a zákonných výnimiek. Započítanie doby zadržania nie je automatické.',
    attachmentsRequired: [
      'Doklad o zaplatení uloženej pokuty alebo trov konania',
      'Potvrdenie zamestnávateľa alebo čestné vyhlásenie o potrebe vodičského oprávnenia pre prácu či rodinu',
      'Potvrdenie o absolvovaní odborného poradenstva u dopravného psychológa (ak bolo uložené)',
    ],
  },
  {
    id: 'appeal_retention_decision_70',
    title: 'Odvolanie proti rozhodnutiu o zadržaní vodičského preukazu',
    legalBasis: '§ 70 ods. 7 zákona č. 8/2009 Z. z. v spojení s § 53 a nasl. Správneho poriadku',
    priceEur: 19,
    categoryLabel: 'Podanie s odporúčanou kontrolou advokáta',
    requiresLawyerWarning: true,
    shortDescription:
      'Vzor odvolania proti rozhodnutiu o zadržaní vodičského preukazu. Prípustnosť, lehotu a spôsob podania overte podľa poučenia a dátumu doručenia.',
    whenToUse:
      'Ak nesúhlasíte s dôvodmi zadržania uvedenými v rozhodnutí dopravného inšpektorátu, alebo ak pominuli zákonné dôvody na ďalšie zadržiavanie preukazu.',
    attachmentsRequired: [
      'Kópia napadnutého rozhodnutia o zadržaní vodičského preukazu',
      'Relevantné dôkazné prílohy (lekárska správa, svedecké vyhlásenie, záznam z kontroly)',
    ],
  },
];

/**
 * Verejný katalóg odborníkov. Zverejňujte iba skutočných odborníkov, ktorí so zápisom súhlasili
 * a ktorých oprávnenie bolo overené v príslušnom registri. Ukážkové profily sem nepatria.
 * Nový partner = jeden záznam; odznak, zvýraznenie, štítok aj poradie sa riadia poľom `plan`.
 */
export const SPECIALISTS_CATALOG: SpecialistProfile[] = [];

const PLAN_ORDER: SpecialistPlan[] = ['lider', 'overeny', 'zakladny'];

/** Kraje v ustálenom poradí, v každom kraji najprv vyššie predplatné. Pri zhode ostáva poradie z katalógu. */
export function sortSpecialistsByPlan(list: readonly SpecialistProfile[]): SpecialistProfile[] {
  return [...list].sort(
    (a, b) =>
      SLOVAK_REGIONS.indexOf(a.region) - SLOVAK_REGIONS.indexOf(b.region) ||
      PLAN_ORDER.indexOf(a.plan) - PLAN_ORDER.indexOf(b.plan),
  );
}

export const SPECIALIST_CATEGORY_LABELS: Record<SpecialistCategory, string> = {
  advokat: 'Dopravný advokát',
  psycholog: 'Dopravný psychológ',
  lekar: 'Posudkový lekár',
  autoskola: 'Autoškola',
};

/**
 * Orientačná cena kontroly podania. Určuje, účtuje a prijíma ju výlučne nezávislý advokát,
 * preto sa nikdy nepripočítava k cene služieb EB-EU s. r. o.
 */
export const LAWYER_REVIEW_INDICATIVE_PRICE_EUR = 35;

export interface SecondStartChecklistItem {
  id: string;
  stepNumber: string;
  title: string;
  timeframe: string;
  description: string;
  legalNote: string;
}

export const SECOND_START_CHECKLIST: SecondStartChecklistItem[] = [
  {
    id: 'chk-1',
    stepNumber: '01',
    title: 'Skontrolujte potvrdenie o zadržaní vodičského preukazu',
    timeframe: 'Ihneď po kontrole',
    description:
      'Policajt je povinný vydať vám písomné potvrdenie na mieste. Overte, či je v ňom zaškrtnuté povolenie na ďalšiu jazdu (najviac na 15 dní a len na území SR). Ak povolenie udelené nie je, nesmiete pokračovať v jazde.',
    legalNote: '§ 70 ods. 4 a § 71 ods. 2 zákona č. 8/2009 Z. z.',
  },
  {
    id: 'chk-2',
    stepNumber: '02',
    title: 'Zabezpečte legálny odvoz vozidla z miesta kontroly',
    timeframe: 'Prvé 2 hodiny',
    description:
      'Ak nemáte povolenú dočasnú jazdu, vozidlo môže prevziať iný spôsobilý vodič, asistenčná služba z vášho PZP/havarijného poistenia alebo ho bezpečne odparkujte mimo vozovky.',
    legalNote: 'Jazda bez oprávnenia počas zadržania je závažným porušením s rizikom predĺženia zákazu.',
  },
  {
    id: 'chk-3',
    stepNumber: '03',
    title: 'Overte lehotu úhrady blokovej pokuty',
    timeframe: 'Podľa dokladu o pokute',
    description:
      'Pri zadržaní podľa § 71 ods. 1 má úhrada v 15-dňovej lehote z potvrdenia význam pre postup vrátenia podľa odsekov 4 a 5. Uschovajte si doklad o úhrade a overte postup u príslušného orgánu.',
    legalNote: '§ 71 ods. 2, 4 a 5 zákona č. 8/2009 Z. z.',
  },
  {
    id: 'chk-4',
    stepNumber: '04',
    title: 'Sledujte poštovú schránku alebo e-Schránku (Slovensko.sk)',
    timeframe: '1. až 15. deň',
    description:
      'Rozhodnutie o zadržaní sa nevydáva pri každom dôvode zadržania. Ak vám príde rozhodnutie, overte poučenie o opravnom prostriedku a dátum doručenia; pri splnení zákonných podmienok môže nastať aj fikcia doručenia.',
    legalNote: '§ 70 ods. 7 zákona č. 8/2009 Z. z.',
  },
  {
    id: 'chk-5',
    stepNumber: '05',
    title: 'Overte nariadené vyšetrenia a ich lehoty',
    timeframe: 'Podľa doručeného rozhodnutia',
    description:
      'Ak vám orgán nariadil vyšetrenie alebo poradenstvo, riaďte sa lehotami v rozhodnutí. Pri preskúmaní psychiatrom podľa § 91 ods. 4 zákon stanovuje lehotu 30 dní od doručenia rozhodnutia; nečakajte až na koniec zákazu.',
    legalNote: '§ 91 ods. 4 zákona č. 8/2009 Z. z.',
  },
];

export interface PreventionQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const PREVENTION_QUIZ_QUESTIONS: PreventionQuizQuestion[] = [
  {
    id: 'q1',
    question:
      'Ako sa posudzuje možné trestnoprávne riziko pri alkohole alebo odmietnutí vyšetrenia?',
    options: [
      'Vždy rozhoduje výlučne jedna presná nameraná hodnota',
      'Podľa zákonných podmienok a okolností konkrétneho prípadu',
      'Odmietnutie vyšetrenia nikdy nemá právne následky',
    ],
    correctIndex: 1,
    explanation:
      'Hodnota 1,00 ‰ je orientačný údaj používaný v praxi, nie automatická zákonná hranica. Pri odmietnutí vyšetrenia sú dôležité aj jeho zákonné podmienky vrátane rizika pre zdravie.',
  },
  {
    id: 'q2',
    question:
      'Ako rýchlo ľudský organizmus priemerne odbúrava alkohol (tzv. zostatkový alkohol ráno po oslave)?',
    options: [
      'Približne 0,10 až 0,15 ‰ za hodinu — studená sprcha ani káva odbúravanie neurýchlia',
      'Približne 0,50 ‰ za hodinu, ak vypijete silnú kávu a raňajkujete',
      'Po 5 hodinách spánku je krv vždy úplne čistá bez ohľadu na množstvo',
    ],
    correctIndex: 0,
    explanation:
      'Rýchlosť odbúravania je individuálna a odhad nezaručuje nulovú hladinu ani bezpečnú jazdu. Káva, sprcha či fyzický pohyb odbúravanie spoľahlivo neurýchlia; pri pochybnostiach nejazdite.',
  },
  {
    id: 'q3',
    question:
      'Čo má vodič urobiť po zaplatení blokovej pokuty, pre ktorú mu bol zadržaný vodičský preukaz podľa § 71?',
    options: [
      'Musí absolvovať psychotesty a nové skúšky v autoškole',
      'Uschovať doklad o úhrade a overiť postup vrátenia u príslušného orgánu',
      'Preukaz ostáva zadržaný minimálne 6 mesiacov',
    ],
    correctIndex: 1,
    explanation:
      'Pri zadržaní podľa § 71 si overte lehotu úhrady na doklade o pokute a postup vrátenia u príslušného orgánu. Zohľadniť treba aj prípadné iné dôvody zadržania.',
  },
  {
    id: 'q4',
    question:
      'Kedy môže vodič požiadať o podmienečné upustenie od výkonu zvyšku zákazu činnosti viesť motorové vozidlá?',
    options: [
      'Kedykoľvek po zaplatení pokuty, aj po 1 mesiaci',
      'Najskôr po uplynutí polovice uloženej doby zákazu činnosti a splnení zákonných povinností',
      'O skrátenie zákazu činnosti na Slovensku nie je možné vôbec požiadať',
    ],
    correctIndex: 1,
    explanation:
      'Možnosť upustenia závisí od druhu konania, splnenia zákonných podmienok a výnimiek. Započítanie doby zadržania a presný dátum overte podľa rozhodnutia a s odborníkom.',
  },
];
