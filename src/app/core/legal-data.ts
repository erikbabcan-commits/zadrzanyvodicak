export type RetentionReason =
  | 'alcohol'
  | 'refusal'
  | 'unpaid_fine'
  | 'serious_offense'
  | 'medical_psych'
  | 'execution';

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

export interface SpecialistProfile {
  id: string;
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

export const SPECIALISTS_CATALOG: SpecialistProfile[] = [
  {
    id: 'adv-ba-1',
    name: 'JUDr. Martin Kováčik, advokátska kancelária',
    category: 'advokat',
    categoryLabel: 'Dopravný advokát',
    region: 'Bratislavský kraj',
    city: 'Bratislava',
    specialization: 'Dopravné priestupky, § 289 TZ (alkohol za volantom), odvolania proti zadržaniu VP',
    experienceYears: 14,
    responseHours: 3,
    priceIndication: 'Úvodné posúdenie od 45 € · Zastupovanie individuálne',
    lowIncomeFriendly: true,
    lowIncomeNote: 'Poskytuje 15-minútovú bezplatnú prvú orientáciu pre vodičov v hmotnej tiesni',
    verifiedBarOrChamberId: 'SAK č. 6412',
    phone: '+421 2 5441 8290',
    email: 'kovacik@dopravnepravo-ba.sk',
    highlights: [
      'Špecializácia výlučne na dopravné právo a správne trestanie',
      'Expresná kontrola odvolania do 24 hodín',
      'Zastupovanie pred ODI Bratislava, Pezinok, Senec a Malacky',
    ],
  },
  {
    id: 'adv-za-2',
    name: 'JUDr. Elena Hrušková & Partneri',
    category: 'advokat',
    categoryLabel: 'Dopravný advokát',
    region: 'Žilinský kraj',
    city: 'Žilina',
    specialization: 'Trestné konania v doprave, podmienečné upustenie po 1/2 zákazu, firemné flotily',
    experienceYears: 11,
    responseHours: 4,
    priceIndication: 'Kontrola podania 40 € · Kompletné zastupovanie podľa dohody',
    lowIncomeFriendly: false,
    verifiedBarOrChamberId: 'SAK č. 5890',
    phone: '+421 41 562 3910',
    email: 'hruskova@ak-zilina.sk',
    highlights: [
      'Skúsenosti s obhajobou v skrátenom vyšetrovaní ("superrýchle konanie")',
      'Príprava žiadostí o upustenie od zvyšku zákazu činnosti',
      'Online aj osobné konzultácie pre severné Slovensko',
    ],
  },
  {
    id: 'adv-ke-3',
    name: 'Mgr. Tomáš Varga, advokát',
    category: 'advokat',
    categoryLabel: 'Dopravný advokát',
    region: 'Košický kraj',
    city: 'Košice',
    specialization: 'Správne konanie pred dopravným inšpektorátom, exekučné blokácie VP, alkohol',
    experienceYears: 9,
    responseHours: 2,
    priceIndication: 'Odborná kontrola dokumentu 35 € · Konzultácia 50 €',
    lowIncomeFriendly: true,
    lowIncomeNote: 'Spolupracuje s Centrom právnej pomoci a umožňuje splátkový režim',
    verifiedBarOrChamberId: 'SAK č. 7104',
    phone: '+421 55 622 4718',
    email: 'varga@advokat-varga-ke.sk',
    highlights: [
      'Rýchle prehodnotenie zákonnosti zadržania podľa § 70 a § 71',
      'Riešenie exekučného zadržania vodičského preukazu a splátkových dohôd',
      'Pokrytie Košického a Prešovského kraja',
    ],
  },
  {
    id: 'adv-tt-4',
    name: 'JUDr. Richard Bielik, PhD.',
    category: 'advokat',
    categoryLabel: 'Dopravný advokát',
    region: 'Trnavský kraj',
    city: 'Trnava',
    specialization: 'Odmietnutie dychovej skúšky, znalecké dokazovanie, dopravné nehody',
    experienceYears: 16,
    responseHours: 4,
    priceIndication: 'Konzultácia prípadu 60 € · Kontrola odvolania 45 €',
    lowIncomeFriendly: false,
    verifiedBarOrChamberId: 'SAK č. 4921',
    phone: '+421 33 551 2094',
    email: 'bielik@pravo-doprava.sk',
    highlights: [
      'Bývalý metodik správneho konania s hlbokou znalosťou procesných chýb',
      'Zastupovanie v Trnave, Nitre a Trenčíne',
      'Dôraz na zachovanie vodičského oprávnenia profesionálnych vodičov',
    ],
  },
  {
    id: 'psy-ba-1',
    name: 'PhDr. Jana Gregorová — Dopravná psychológia',
    category: 'psycholog',
    categoryLabel: 'Dopravný psychológ',
    region: 'Bratislavský kraj',
    city: 'Bratislava',
    specialization: 'Preskúmanie psychickej spôsobilosti a odborné poradenstvo pre vodičov po alkohole',
    experienceYears: 18,
    responseHours: 6,
    priceIndication: 'Psychologické vyšetrenie 95 € · Odborné poradenstvo podľa sadzobníka',
    lowIncomeFriendly: true,
    lowIncomeNote: 'Znížená sadzba -20 % pre uchádzačov v evidencii ÚPSVaR a osamelých rodičov',
    verifiedBarOrChamberId: 'SKP certifikát DP-0142',
    phone: '+421 2 4363 1180',
    email: 'ambilancia@dopravnapsychologia-ba.sk',
    highlights: [
      'Akreditované pracovisko pre odborné poradenstvo podľa § 91 zákona č. 8/2009 Z. z.',
      'Termíny na vstupné posúdenie spravidla do 5 pracovných dní',
      'Vydanie dokladu o psychickej spôsobilosti priamo po vyšetrení',
    ],
  },
  {
    id: 'psy-bb-2',
    name: 'Mgr. Peter Štefánik — Centrum dopravnej psychológie',
    category: 'psycholog',
    categoryLabel: 'Dopravný psychológ',
    region: 'Banskobystrický kraj',
    city: 'Banská Bystrica',
    specialization: 'Psychotesty pre vrátenie vodičského preukazu, skupinové a individuálne poradenstvo',
    experienceYears: 12,
    responseHours: 6,
    priceIndication: 'Preskúmanie spôsobilosti 85 € · Odborné poradenstvo 240 €',
    lowIncomeFriendly: true,
    lowIncomeNote: 'Možnosť rozloženia platby za odborné poradenstvo na 2 časti',
    verifiedBarOrChamberId: 'SKP certifikát DP-0219',
    phone: '+421 48 415 2800',
    email: 'info@psychotesty-bb.sk',
    highlights: [
      'Pokojný, vecný prístup bez zbytočného stresu pre klienta',
      'Pravidelné otváracie termíny skupinového odborného poradenstva',
      'Dostupnosť pre celý Banskobystrický a Nitriansky kraj',
    ],
  },
  {
    id: 'lek-nr-1',
    name: 'MUDr. Milan Černý — Posudková ambulancia pre vodičov',
    category: 'lekar',
    categoryLabel: 'Posudkový lekár',
    region: 'Nitriansky kraj',
    city: 'Nitra',
    specialization: 'Lekárske posúdenie zdravotnej spôsobilosti a koordinácia vyšetrenia závislosti',
    experienceYears: 21,
    responseHours: 8,
    priceIndication: 'Lekársky posudok 45 € · Toxikologické a pečeňové testy podľa laboratória',
    lowIncomeFriendly: true,
    lowIncomeNote: 'Bezplatná telefonická konzultácia, ktoré odbery vybavíte cez obvodného lekára',
    verifiedBarOrChamberId: 'SLK reg. A-39812',
    phone: '+421 37 652 9011',
    email: 'ambulancia@posudkovylekar-nr.sk',
    highlights: [
      'Presný zoznam potrebných laboratórnych odberov (CDT, GGT) pred návštevou psychiatra',
      'Zabraňuje zbytočnému zamietnutiu posudku pre chýbajúce prílohy',
      'Spolupráca s dopravnými psychológmi v regióne',
    ],
  },
  {
    id: 'aut-tn-1',
    name: 'Autoškola ŠTART+ (Preskúšanie a kondičné jazdy)',
    category: 'autoskola',
    categoryLabel: 'Autoškola a preskúšanie',
    region: 'Trenčiansky kraj',
    city: 'Trenčín',
    specialization: 'Príprava na preskúšanie odbornej spôsobilosti, testy z pravidiel a kondičné jazdy',
    experienceYears: 15,
    responseHours: 4,
    priceIndication: 'Prípravný balík na preskúšanie 79 € · Kondičná jazda 28 € / 45 min.',
    lowIncomeFriendly: true,
    lowIncomeNote: 'Bezplatný prístup k cvičným elektronickým testom pre klientov Druhého štartu',
    verifiedBarOrChamberId: 'SKVZA reg. TN-048',
    phone: '+421 32 743 5512',
    email: 'kurzy@autoskolastart-tn.sk',
    highlights: [
      'Cielená príprava na nové elektronické testy MV SR a cvičisko',
      'Zabezpečenie vozidla a termínu na skúšku pred skúšobným komisárom',
      'Individuálne kondičné jazdy po dlhšej pauze za volantom',
    ],
  },
  {
    id: 'aut-po-2',
    name: 'Autoškola Východ — Centrum návratu vodičov',
    category: 'autoskola',
    categoryLabel: 'Autoškola a preskúšanie',
    region: 'Prešovský kraj',
    city: 'Prešov',
    specialization: 'Rekondičný výcvik a preskúšanie odbornej spôsobilosti skupiny B, C, CE',
    experienceYears: 13,
    responseHours: 5,
    priceIndication: 'Kompletná príprava na skúšku 85 € · Kondičná jazda 25 €',
    lowIncomeFriendly: false,
    verifiedBarOrChamberId: 'SKVZA reg. PO-031',
    phone: '+421 51 772 1940',
    email: 'vratenievp@autoskolavychod.sk',
    highlights: [
      'Špecializácia na profesionálnych vodičov aj bežných motoristov po zákaze',
      'Vysoká úspešnosť na prvom termíne preskúšania',
      'Kompletná administratíva prihlášky na dopravný inšpektorát',
    ],
  },
];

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
