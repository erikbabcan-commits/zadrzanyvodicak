import { DocumentTemplateId, RetentionReason } from './legal-data';

export type GuideCategory =
  | 'alkohol'
  | 'lehoty'
  | 'psychotesty'
  | 'pokuty';

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideFaq {
  question: string;
  answer: string;
}

export interface LegalGuideArticle {
  slug: string;
  title: string;
  metaDescription: string;
  category: GuideCategory;
  categoryLabel: string;
  legalBasis: string;
  readTimeMinutes: number;
  updatedLabel: string;
  lead: string;
  warningNote: string;
  sections: GuideSection[];
  faqs: GuideFaq[];
  recommendedReason: RetentionReason;
  recommendedAlcoholPermille?: number;
  recommendedDocumentId: DocumentTemplateId;
}

export const SEO_GUIDE_SLUGS: string[] = [
  'alkohol-za-volantom-pod-1-promile',
  'trestny-cin-289-alkohol-nad-1-promile',
  'nezaplatena-blokova-pokuta-71',
  'vratenie-vodicaku-po-polovici-zakazu',
  'psychotesty-a-odborne-poradenstvo',
  'tri-zavazne-priestupky-za-12-mesiacov',
  'exekucne-zadrzanie-vodicskeho-preukazu',
  'zostatkovy-alkohol-rano-po-oslave',
];

export const LEGAL_GUIDES: LegalGuideArticle[] = [
  {
    slug: 'alkohol-za-volantom-pod-1-promile',
    title: 'Zadržaný vodičský preukaz za alkohol do 1 promile: Postup, pokuta a lehota',
    metaDescription:
      'Ako postupovať po zadržaní vodičského preukazu za alkohol pod 0,48 mg/l (do 1,00 ‰) na Slovensku. Prehľad pokút, zákazu činnosti, psychotestov a žiadosti po polovici trestu.',
    category: 'alkohol',
    categoryLabel: 'Alkohol & § 289 TZ',
    legalBasis: '§ 70 zákona č. 8/2009 Z. z. · § 22 zákona o priestupkoch',
    readTimeMinutes: 6,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Aj nižšia nameraná hodnota alkoholu môže viesť k sankciám. Právna kvalifikácia a ďalšie povinnosti závisia od okolností a dôkazov; samotná hodnota automaticky nevylučuje trestnoprávne posúdenie.',
    warningNote:
      'Na Slovensku platí prísna nulová tolerancia alkoholu za volantom. Správny orgán posudzuje každý prípad individuálne a výsledok konania nemožno vopred zaručiť.',
    sections: [
      {
        heading: 'Čo sa deje prvých 15 dní po kontrole',
        paragraphs: [
          'Pri zadržaní preukazu policajt bezodkladne vydá potvrdenie. Ďalšiu jazdu môže povoliť len za zákonných podmienok a v rozsahu uvedenom v potvrdení; pri podozrení na ovplyvnenie alkoholom nejazdite.',
          'Policajt zašle zadržaný preukaz príslušnému orgánu. Pri niektorých dôvodoch zadržania sa rozhodnutie vydáva do 15 dní, zákon však upravuje aj výnimky. Lehota na opravný prostriedok závisí od druhu a doručenia rozhodnutia.',
        ],
      },
      {
        heading: 'Orientačná výška pokuty a dĺžka zákazu činnosti',
        paragraphs: [
          'Možná sankcia závisí od presnej skutkovej podstaty, právnej kvalifikácie a rozhodnutia. Samotná hodnota alkoholu neurčuje, či pôjde o priestupok alebo trestný čin; výšku pokuty ani dĺžku zákazu z nej nemožno spoľahlivo vypočítať.',
        ],
        bullets: [
          'Pokuta sa ukladá s prihliadnutím na nameranú hodnotu, doterajšiu kartu vodiča a okolnosti skutku.',
          'Podmienky prípadnej žiadosti o upustenie od zvyšku zákazu závisia od druhu konania a zákonných výnimiek.',
          'Možnosť opravného prostriedku a jeho lehotu overte podľa poučenia a dátumu doručenia konkrétneho rozhodnutia.',
        ],
      },
      {
        heading: 'Povinné vyšetrenia pred návratom za volant',
        paragraphs: [
          'Pri dôvodnom podozrení z alkoholu alebo odmietnutia vyšetrenia zákon v § 91 ods. 4 upravuje rozhodnutie o preskúmaní zdravotnej spôsobilosti psychiatrom a následné odborné poradenstvo. Psychologické vyšetrenie a ďalšie povinnosti závisia od konkrétneho právneho režimu a rozhodnutí.',
          'Dodržte lehoty uvedené v doručených rozhodnutiach. Na preskúmanie zdravotnej spôsobilosti psychiatrom podľa § 91 ods. 4 zákon stanovuje 30 dní od doručenia rozhodnutia; termín poradenstva overte u príslušného orgánu.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Môžem požiadať o skrátenie zákazu činnosti na polovicu?',
        answer:
          'V niektorých prípadoch možno po uplynutí polovice zákazu požiadať o upustenie od jeho zvyšku. Podmienky, výnimky a započítanie doby zadržania si overte podľa rozhodnutia a s odborníkom; vyhovenie nie je automatické.',
      },
      {
        question: 'Musím robiť nové skúšky v autoškole?',
        answer:
          'Povinnosť preskúšania závisí od právneho režimu a konkrétnych okolností. Overte ju podľa rozhodnutia príslušného orgánu.',
      },
    ],
    recommendedReason: 'alcohol',
    recommendedAlcoholPermille: 0.45,
    recommendedDocumentId: 'waiver_half_ban_14',
  },
  {
    slug: 'trestny-cin-289-alkohol-nad-1-promile',
    title: 'Alkohol nad 1 promile (0,48 mg/l) alebo odmietnutie skúšky: § 289 Trestného zákona',
    metaDescription:
      'Čo znamená hranica 0,48 mg/l (1,00 ‰) a odmietnutie dychovej skúšky na Slovensku. Priebeh trestného konania podľa § 289 TZ, superrýchle konanie a úloha obhajcu.',
    category: 'alkohol',
    categoryLabel: 'Alkohol & § 289 TZ',
    legalBasis: '§ 289 Trestného zákona č. 300/2005 Z. z.',
    readTimeMinutes: 7,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Vyššia nameraná hodnota alkoholu alebo odmietnutie vyšetrenia môže viesť k podozreniu z trestného činu podľa § 289 Trestného zákona. Rozhodujú zákonné podmienky a okolnosti konkrétneho prípadu, nie samotná orientačná hranica.',
    warningNote:
      'Podozrenie neznamená odsúdenie ani automatický zápis v registri trestov. V trestnej veci odporúčame individuálnu konzultáciu s obhajcom.',
    sections: [
      {
        heading: 'Superrýchle konanie a prvé hodiny po zadržaní',
        paragraphs: [
          'Podľa okolností môže polícia vykonať procesné úkony alebo obmedziť osobnú slobodu, ak sú splnené zákonné podmienky. Skrátené vyšetrovanie ani rozhodnutie trestným rozkazom v konkrétnej lehote nie sú automatické.',
          'Vodič má od prvého momentu právo zvoliť si obhajcu a poradiť sa s ním pred podaním výpovede. Unáhlené vyjadrenie bez znalosti spisového materiálu môže zhoršiť procesnú pozíciu.',
        ],
      },
      {
        heading: 'Aké tresty súd ukladá pri § 289 TZ',
        paragraphs: [
          'Druh a výmera trestu závisia od konkrétnej skutkovej podstaty a okolností. Trestný zákon pri ohrození pod vplyvom návykovej látky upravuje viacero skutkových podstát a sadzieb; rozhoduje súd.',
        ],
        bullets: [
          'Odsúdenie za prečin sa zapisuje do registra trestov, kým nedôjde k zahladeniu odsúdenia.',
          'Proti trestnému rozkazu možno podať odpor v lehote 8 dní od jeho doručenia — odpor vždy konzultujte s advokátom.',
          'Po výkone polovice trestu môže súd pri splnení podmienok podmienečne upustiť od zvyšku podľa § 69 Trestného zákona; niektoré prípady zákon vylučuje.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Je odmietnutie dychovej skúšky miernejšie ako nafúkanie nad 1 promile?',
        answer:
          'Odmietnutie vyšetrenia môže naplniť § 289 ods. 2 Trestného zákona, ak sú splnené jeho podmienky, vrátane toho, že vyšetrenie nie je spojené s nebezpečenstvom pre zdravie. Konkrétne okolnosti posudzuje príslušný orgán.',
      },
      {
        question: 'Kedy môžem požiadať súd o vrátenie vodičského preukazu po polovici trestu?',
        answer:
          'Možnosť upustenia závisí od zákonných podmienok a výnimiek. Začiatok výkonu zákazu a započítanie doby zadržania si overte podľa rozhodnutia a s advokátom.',
      },
    ],
    recommendedReason: 'alcohol',
    recommendedAlcoholPermille: 1.25,
    recommendedDocumentId: 'appeal_retention_decision_70',
  },
  {
    slug: 'nezaplatena-blokova-pokuta-71',
    title: 'Zadržaný vodičák pre nezaplatenú blokovú pokutu (§ 71): Ako ho získať späť za pár dní',
    metaDescription:
      'Postup pri zadržaní preukazu podľa § 71 pre nezaplatenú blokovú pokutu. Lehotu úhrady a spôsob vrátenia overte podľa dokladov a u príslušného orgánu.',
    category: 'pokuty',
    categoryLabel: 'Pokuty & exekúcie',
    legalBasis: '§ 71 ods. 1 až 8 zákona č. 8/2009 Z. z.',
    readTimeMinutes: 4,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Zadržanie vodičského preukazu podľa § 71 nie je zákazom činnosti. Slúži len ako dočasné zabezpečenie úhrady blokovej pokuty, s ktorou ste na mieste súhlasili, ale nemali ste pri sebe dostatočnú hotovosť alebo funkčnú platobnú kartu.',
    warningNote:
      'Pri zadržaní podľa § 71 ods. 1 zákon rozlišuje úhradu v 15-dňovej lehote uvedenej v potvrdení a neskoršiu úhradu. Splatnosť pokuty si overte aj na doklade a ďalší postup u príslušného orgánu.',
    sections: [
      {
        heading: 'Presný 3-krokový postup vrátenia podľa § 71',
        paragraphs: [
          'Pri zadržaní podľa § 71 ods. 1 policajt vydá potvrdenie s povolením ďalšej jazdy na 15 dní na území SR a uvedie spôsob vrátenia. Podľa § 71 ods. 4 a 5 má úhrada v tejto lehote význam pre ďalší postup; ak lehota uplynula, kontaktujte príslušný orgán.',
        ],
        bullets: [
          'Krok 1: Overte lehotu a spôsob úhrady na doklade o pokute a uschovajte si potvrdenie o platbe.',
          'Krok 2: Informujte príslušný orgán o zaplatení a riaďte sa spôsobom vrátenia uvedeným v potvrdení. Písomná žiadosť nie je všeobecnou zákonnou podmienkou.',
          'Krok 3: V prípade úhrady v lehote sa preukaz vracia bezodkladne po tom, čo sa polícia o úhrade dozvie, ak nebránia ďalšie nezaplatené pokuty alebo iný dôvod. Preukaz sa spravidla preberá osobne; zákon upravuje aj výnimky pre cudzincov.'
        ],
      },
    ],
    faqs: [
      {
        question: 'Môžem počas týchto 15 dní šoférovať aj v zahraničí?',
        answer:
          'Nie. Potvrdenie o zadržaní vodičského preukazu s povolenou dočasnou jazdou platí výlučne na území Slovenskej republiky.',
      },
      {
        question: 'Potrebujem pri § 71 psychotesty alebo lekársku prehliadku?',
        answer:
          'Nie. Pri zadržaní výlučne z dôvodu nezaplatenej blokovej pokuty sa žiadne zdravotné ani psychologické vyšetrenia nevyžadujú.',
      },
    ],
    recommendedReason: 'unpaid_fine',
    recommendedDocumentId: 'return_unpaid_fine_71',
  },
  {
    slug: 'vratenie-vodicaku-po-polovici-zakazu',
    title: 'Žiadosť o vrátenie vodičského preukazu po polovici zákazu činnosti (1/2 trestu)',
    metaDescription:
      'Kompletný návod, kedy a ako podať žiadosť o podmienečné upustenie od výkonu zvyšku zákazu činnosti podľa § 14 zákona o priestupkoch a § 69 Trestného zákona.',
    category: 'lehoty',
    categoryLabel: 'Lehoty & vrátenie VP',
    legalBasis: '§ 14 ods. 3 zákona č. 372/1990 Zb. · § 69 Trestného zákona',
    readTimeMinutes: 5,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Po vykonaní polovice zákazu môže byť pri splnení zákonných podmienok možné požiadať o upustenie od jeho zvyšku. V priestupkovom a trestnom konaní platia odlišné pravidlá a výnimky; o treste rozhoduje súd podmienečne.',
    warningNote:
      'Na vyhovenie neexistuje automatický právny nárok. Zákon obsahuje aj výnimky vrátane niektorých predchádzajúcich postihov; podmienky a príslušnosť orgánu overte s odborníkom.',
    sections: [
      {
        heading: 'Od akého dňa sa počíta polovica zákazu',
        paragraphs: [
          'Začiatok výkonu zákazu a prípadné započítanie doby zadržania závisia od druhu konania a rozhodnutia. Presný dátum a prípadné zákonné výnimky overte u príslušného orgánu alebo s advokátom.',
        ],
      },
      {
        heading: 'Čo zvyšuje presvedčivosť žiadosti',
        paragraphs: [
          'V žiadosti uveďte pravdivé okolnosti a prípadné dôkazy relevantné pre zákonné podmienky. Neexistuje záruka úspechu ani univerzálny zoznam príloh.',
        ],
        bullets: [
          'Priložený doklad o úplnom zaplatení pokuty alebo peňažného trestu.',
          'Potvrdenie zamestnávateľa, živnostenské oprávnenie alebo rodinné dôvody preukazujúce pracovnú/sociálnu potrebu vodičského preukazu.',
          'Doklad o včasnom absolvovaní odborného poradenstva u dopravného psychológa a lekárskej prehliadky (ak boli nariadené).',
        ],
      },
    ],
    faqs: [
      {
        question: 'Čo ak žiadosť podám o mesiac skôr, pred uplynutím polovice zákazu?',
        answer:
          'Predčasná žiadosť nemusí spĺňať zákonné podmienky. Presný dátum, započítanie doby zadržania a zákonné výnimky overte u príslušného orgánu alebo s advokátom; kalkulačka ich spoľahlivo neurčí.',
      },
      {
        question: 'Koľko trvá rozhodnutie o upustení od zvyšku zákazu?',
        answer:
          'Lehoty závisia od druhu konania, náročnosti veci a prípadného predĺženia. Overte ich u príslušného správneho orgánu alebo súdu; termín rozhodnutia nemožno zaručiť.',
      },
    ],
    recommendedReason: 'serious_offense',
    recommendedDocumentId: 'waiver_half_ban_14',
  },
  {
    slug: 'psychotesty-a-odborne-poradenstvo',
    title: 'Dopravný psychológ, psychotesty a odborné poradenstvo: Priebeh, ceny a lehoty',
    metaDescription:
      'Rozdiel medzi preskúmaním psychickej spôsobilosti a odborným poradenstvom pre vodičov po alkohole (§ 91). Koľko sedení trvá, koľko stojí a kedy sa objednať.',
    category: 'psychotesty',
    categoryLabel: 'Psychotesty & autoškola',
    legalBasis: '§ 89, § 90 a § 91 ods. 4 zákona č. 8/2009 Z. z.',
    readTimeMinutes: 5,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Vodiči si často zamieňajú jednorazové psychotesty s viacdňovým odborným poradenstvom. Ak vám dopravný inšpektorát nariadil obe povinnosti, zlé načasovanie môže oddialiť vrátenie vodičského preukazu o celé mesiace.',
    warningNote:
      'Odborné poradenstvo môže vykonávať len certifikovaný dopravný psychológ zapísaný v príslušnom zozname. Overte si certifikát pracoviska vopred.',
    sections: [
      {
        heading: 'Aký je rozdiel medzi psychotestami a odborným poradenstvom',
        paragraphs: [
          'Preskúmanie psychickej spôsobilosti (psychotesty) prebieha spravidla v jeden deň (2 až 3 hodiny) a preveruje pozornosť, reakčný čas, zvládanie stresu a osobnostné predpoklady na vedenie vozidla.',
          'Odborné poradenstvo podľa § 91 ods. 4 sa týka najmä prípadov alkoholu a iných návykových látok. Rehabilitačný program podľa § 91 ods. 3 je odlišné opatrenie pri troch závažných porušeniach; rozsah a termíny overte podľa rozhodnutia a u posudzujúceho psychológa.',
        ],
      },
      {
        heading: 'Orientačné ceny a úspora času',
        paragraphs: [
          'Ceny sa líšia podľa regiónu a pracoviska. Preskúmanie psychickej spôsobilosti sa pohybuje orientačne od 80 € do 120 €, odborné poradenstvo od 210 € do 280 € a lekársky posudok (vrátane prípadného psychiatrického vyšetrenia závislosti) od 40 € do 90 €.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Môžem absolvovať odborné poradenstvo ešte počas trvania zákazu činnosti?',
        answer:
          'Termín a postup závisia od doručeného rozhodnutia a konkrétneho opatrenia. Overte ich s príslušným orgánom a psychológom; neodkladajte povinnosti len preto, že zákaz ešte trvá.',
      },
      {
        question: 'Existujú zľavy pre vodičov s nízkym príjmom?',
        answer:
          'Niektoré akreditované pracoviská zapojené v našej iniciatíve Druhý štart za volantom umožňujú rozdelenie platby na dve časti alebo poskytujú zníženú sadzbu uchádzačom evidovaným na ÚPSVaR.',
      },
    ],
    recommendedReason: 'medical_psych',
    recommendedDocumentId: 'return_after_ban_70',
  },
  {
    slug: 'tri-zavazne-priestupky-za-12-mesiacov',
    title: 'Pravidlo 3× a dosť: Tri závažné priestupky za 12 mesiacov a doškoľovací kurz',
    metaDescription:
      'Čo nasleduje po spáchaní troch závažných dopravných priestupkov počas 12 mesiacov na Slovensku: doškoľovací kurz v autoškole, preskúmanie spôsobilosti a preskúšanie.',
    category: 'lehoty',
    categoryLabel: 'Lehoty & vrátenie VP',
    legalBasis: '§ 91 ods. 3 zákona č. 8/2009 Z. z.',
    readTimeMinutes: 5,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Podľa § 91 ods. 3 ide o situáciu, keď držiteľ vodičského oprávnenia poruší pravidlá závažným spôsobom, hoci ich v predchádzajúcich 12 mesiacoch už dvakrát závažným spôsobom porušil. Rozhoduje konkrétne zákonné vymedzenie skutkov, spôsob ich započítania a prípadné prechodné pravidlá.',
    warningNote:
      'Lehoty na splnenie uložených povinností sú záväzné — pri ich zmeškaní hrozí odobratie vodičského oprávnenia až do preukázania spôsobilosti.',
    sections: [
      {
        heading: 'Čo zahŕňa rozhodnutie pri 3 závažných priestupkoch',
        paragraphs: [
          'Podľa aktuálneho § 91 ods. 3 orgán Policajného zboru rozhodne o rehabilitačnom programe pre vodičov, doškoľovacom kurze a preskúšaní odbornej spôsobilosti. Zdravotné či psychologické vyšetrenie môže byť uložené aj z iného zákonného dôvodu; nie je automaticky súčasťou tohto ustanovenia.',
        ],
        bullets: [
          'Rozsah doškoľovacieho kurzu si overte podľa rozhodnutia a u oprávnenej autoškoly.',
          'Rozsah preskúšania a skupinu vodičského oprávnenia určuje zákonný režim a rozhodnutie orgánu.',
          'Osobitný režim pre skupinu B počas zákonom určenej dvojročnej lehoty sa týka dvoch závažných porušení alebo prekročení rýchlosti; platia ďalšie podmienky § 91a.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Počítajú sa do pravidla 3× a dosť aj drobné pokuty za parkovanie?',
        answer:
          'Podľa § 91 ods. 3 sa posudzujú porušenia pravidiel cestnej premávky závažným spôsobom. Ich vymedzenie a započítanie konkrétneho skutku overte podľa aktuálneho znenia zákona a rozhodnutia.',
      },
    ],
    recommendedReason: 'serious_offense',
    recommendedDocumentId: 'return_after_ban_70',
  },
  {
    slug: 'exekucne-zadrzanie-vodicskeho-preukazu',
    title: 'Zadržanie vodičského preukazu exekútorom: Podmienky odblokovania a výživné',
    metaDescription:
      'Kedy možno vydať exekučný príkaz na zadržanie vodičského preukazu a ako overiť podmienky jeho zrušenia.',
    category: 'pokuty',
    categoryLabel: 'Pokuty & exekúcie',
    legalBasis: '§ 70 zákona č. 8/2009 Z. z. · § 179a Exekučného poriadku',
    readTimeMinutes: 4,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Súdny exekútor môže vydať príkaz na zadržanie vodičského preukazu najmä pri vymáhaní dlžného výživného. Dopravný inšpektorát v takom prípade len vykonáva príkaz exekútora a sám o zrušení zadržania rozhodnúť nemôže.',
    warningNote:
      'Možné výnimky, napríklad súvislosť vodičského preukazu s príjmom povinného, závisia od konkrétneho druhu exekúcie a zákonných podmienok. Svoje okolnosti preukážte príslušnému orgánu a poraďte sa s odborníkom.',
    sections: [
      {
        heading: 'Ako postupovať na rýchle odblokovanie preukazu',
        paragraphs: [
          'Kľúčová komunikácia prebieha priamo so súdnym exekútorom a oprávneným, nie na dopravnom inšpektoráte. Polícia preukaz vráti až po doručení príkazu exekútora na vrátenie vodičského preukazu.',
        ],
        bullets: [
          'Ak potrebujete vodičák na výkon zamestnania (pracovná zmluva vodiča, kuriéra, technika), podajte exekútorovi návrh na zrušenie príkazu s potvrdením zamestnávateľa.',
          'Pri dlžnom výživnom požiadajte o splátkový kalendár a preukážte pravidelné uhrádzanie bežného výživného aj časti nedoplatku.',
          'V zložitejších exekučných sporoch odporúčame krátku kontrolu podania advokátom.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Môže mi polícia vrátiť preukaz, ak jej ukážem potvrdenie o zaplatení dlhu?',
        answer:
          'Zvyčajne nestačí len bankový výpis. Polícia potrebuje oficiálny príkaz na vrátenie vodičského preukazu doručený priamo od súdneho exekútora.',
      },
    ],
    recommendedReason: 'execution',
    recommendedDocumentId: 'appeal_retention_decision_70',
  },
  {
    slug: 'zostatkovy-alkohol-rano-po-oslave',
    title: 'Zostatkový alkohol ráno po oslave: Prečo káva nefunguje a kedy je bezpečné šoférovať',
    metaDescription:
      'Ako rýchlo ľudské telo odbúrava alkohol, prečo je ranný zostatkový alkohol najčastejšou príčinou straty vodičáku a ako spoľahlivo overiť nulu pred jazdou.',
    category: 'alkohol',
    categoryLabel: 'Alkohol & § 289 TZ',
    legalBasis: 'Nulová tolerancia (0,00 ‰) · § 4 zákona č. 8/2009 Z. z.',
    readTimeMinutes: 4,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Veľká časť zadržaných vodičských preukazov na Slovensku nevzniká pri jazde priamo z baru, ale nasledujúce ráno cestou do práce. Vodič sa cíti triezvy a vyspatý, no pečeň ešte nedokončila odbúravanie večerného alkoholu.',
    warningNote:
      'Online kalkulačka ani osobný alkohol tester nezaručujú nulovú hladinu ani bezpečnú jazdu. Ak máte pochybnosti, neveďte vozidlo a zvoľte iný spôsob dopravy.',
    sections: [
      {
        heading: 'Biologický limit odbúravania (0,10 – 0,15 ‰ za hodinu)',
        paragraphs: [
          'Rýchlosť odbúravania alkoholu sa medzi jednotlivcami líši a môže sa meniť aj v čase. Priemerné hodnoty ani modelový výpočet neslúžia na určenie bezpečného času jazdy.',
          'Studená sprcha, silná káva, energetický nápoj ani výdatné raňajky rýchlosť odbúravania v pečeni nezrýchlia — len zamaskujú únavu a znižujú opatrnosť vodiča.',
        ],
      },
      {
        heading: 'Praktický príklad večera a ranného odchodu',
        paragraphs: [
          'Po večernej konzumácii môže alkohol pretrvať aj nasledujúce ráno. Čas odbúravania sa medzi ľuďmi líši a podľa počtu nápojov nemožno spoľahlivo určiť, kedy je bezpečné šoférovať.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Aký alkohol tester má zmysel kúpiť na rannú kontrolu?',
        answer:
          'Výsledok osobného testera môže ovplyvniť jeho kvalita, kalibrácia a spôsob použitia. Riaďte sa pokynmi výrobcu; ani výsledok 0,00 nemusí zaručiť bezpečnú jazdu.',
      },
    ],
    recommendedReason: 'alcohol',
    recommendedAlcoholPermille: 0.35,
    recommendedDocumentId: 'waiver_half_ban_14',
  },
];

export interface BreathalyzerProduct {
  id: string;
  name: string;
  tierLabel: string;
  sensorType: string;
  accuracy: string;
  calibrationInterval: string;
  priceRangeEur: string;
  bestFor: string;
  highlights: string[];
  partnerDisclosure: string;
}

export const BREATHALYZER_CATALOG: BreathalyzerProduct[] = [
  {
    id: 'bt-personal',
    name: 'Elektrochemický tester — Osobná prevencia (trieda AlcoForce / Sentech)',
    tierLabel: 'Osobný základ s fuel-cell senzorom',
    sensorType: 'Elektrochemický (Fuel-Cell)',
    accuracy: '± 0,05 ‰ pri 0,50 ‰',
    calibrationInterval: 'Každých 12 mesiacov alebo 500 meraní',
    priceRangeEur: '69 € – 95 €',
    bestFor: 'Ranná kontrola zostatkového alkoholu pred cestou do práce',
    highlights: [
      'Nereaguje falošne na acetón, mentol či dym z cigariet (na rozdiel od polovodičových modelov)',
      'Kompaktný rozmer do priehradky alebo tašky, rýchly nábeh do 15 sekúnd',
      'Počítadlo meraní upozorňujúce na termín kalibrácie',
    ],
    partnerDisclosure: 'Orientačné porovnanie (P2 partnerská kategória bez prirážky pre vodiča)',
  },
  {
    id: 'bt-pro-driver',
    name: 'Profesionálny tester s certifikáciou EN 16280 (trieda Dräger / AlcoQuant)',
    tierLabel: 'Najvyššia presnosť pre vodičov',
    sensorType: 'Prémiový elektrochemický senzor (EN 16280)',
    accuracy: '± 0,03 ‰ (meracia stabilita ako policajný prístroj)',
    calibrationInterval: 'Každých 12 mesiacov (autorizovaný servis SR)',
    priceRangeEur: '159 € – 249 €',
    bestFor: 'Vodiči po návrate za volant, profesionálni vodiči a intenzívne používanie',
    highlights: [
      'Európska certifikácia EN 16280 zaručujúca stabilné meranie aj v chladnom počasí',
      'Pamäť posledných meraní a hygienické vymeniteľné náustky',
      'Dlhá životnosť senzora a rýchla lokálna kalibrácia na Slovensku',
    ],
    partnerDisclosure: 'Orientačné porovnanie (P2 partnerská kategória bez prirážky pre vodiča)',
  },
  {
    id: 'bt-fleet',
    name: 'Firemný a flotilový dychový analyzátor (rýchly skríning bez náustka)',
    tierLabel: 'Pre firmy, BOZP a autodopravcov',
    sensorType: 'Priemyselný elektrochemický senzor (pasívny + aktívny režim)',
    accuracy: '± 0,03 ‰ s možnosťou pasívneho skríningu',
    calibrationInterval: 'Každých 6 mesiacov (metrológia)',
    priceRangeEur: '320 € – 490 €',
    bestFor: 'Ranné previerky vodičov vo firemných flotilách a logistike',
    highlights: [
      'Pasívny režim môže slúžiť na orientačný skríning; jeho možnosti závisia od konkrétneho prístroja',
      'Znižuje riziko pracovných nehôd a straty firemných vodičov',
      'Možnosť exportu záznamov pre internú evidenciu BOZP',
    ],
    partnerDisclosure: 'Orientačné porovnanie (P2/B2B kategória)',
  },
];

export interface AlternativeTransportItem {
  id: string;
  name: string;
  mode: 'akutny_odvoz' | 'kazdodenne_dochadzanie' | 'zdielana_mobilita';
  modeLabel: string;
  coverage: string;
  priceIndication: string;
  description: string;
  legalTip: string;
}

export const ALTERNATIVE_TRANSPORT_OPTIONS: AlternativeTransportItem[] = [
  {
    id: 'tr-drink-drive',
    name: 'Drink & Drive / Služba odvozu vášho vozidla',
    mode: 'akutny_odvoz',
    modeLabel: 'Akútny odvoz vozidla',
    coverage: 'Krajské a okresné mestá SR (nonstop)',
    priceIndication: '18 € – 45 € podľa vzdialenosti',
    description:
      'Dvaja vodiči odvezú vás aj vaše vlastné vozidlo bezpečne domov. Kľúčové riešenie, ak ste požili alkohol alebo vám bol na mieste zadržaný preukaz bez povolenia na ďalšiu jazdu.',
    legalTip: 'Ak nemáte povolenú jazdu alebo máte zákaz, vozidlo sami neveďte. Právne následky závisia od okolností.',
  },
  {
    id: 'tr-pzp-assist',
    name: 'Asistenčná služba z vášho PZP alebo havarijného poistenia',
    mode: 'akutny_odvoz',
    modeLabel: 'Akútny odvoz vozidla',
    coverage: 'Celé Slovensko 24/7',
    priceIndication: 'Často v cene existujúceho poistenia (overiť limit odťahu)',
    description:
      'Mnoho vodičov nevie, že základná asistenčná linka na bielej karte môže zabezpečiť bezpečný prevoz vozidla z miesta kontroly na parkovisko alebo do miesta bydliska.',
    legalTip: 'Uložte si číslo asistenčnej služby svojej poisťovne do telefónu.',
  },
  {
    id: 'tr-ids',
    name: 'Integrované dopravné systémy (IDS BK, IDS Východ, IDS ŽSK)',
    mode: 'kazdodenne_dochadzanie',
    modeLabel: 'Každodenné dochádzanie',
    coverage: 'Bratislavský, Košický, Prešovský, Žilinský kraj',
    priceIndication: '25 € – 65 € / mesačný predplatný lístok',
    description:
      'Jednotný cestovný lístok prepájajúci prímestské autobusy, regionálne vlaky a MHD bez nutnosti kupovať lístky zvlášť.',
    legalTip: 'Najekonomickejšia náhrada auta pri 6 až 24-mesačnom zákaze činnosti.',
  },
  {
    id: 'tr-zssk',
    name: 'Železničná spoločnosť Slovensko (ZSSK — Traťové predplatné)',
    mode: 'kazdodenne_dochadzanie',
    modeLabel: 'Každodenné dochádzanie',
    coverage: 'Hlavné a regionálne železničné koridory SR',
    priceIndication: 'Týždenné a mesačné traťové lístky so zľavou do 50 %',
    description:
      'Stabilné spojenie medzi mestami bez ranných kolón, vhodné pri dochádzaní do práce naprieč okresmi.',
    legalTip: 'Predplatné možno kombinovať s bicyklom alebo MHD na posledný kilometer.',
  },
  {
    id: 'tr-ebike',
    name: 'Elektrobicykel s výkonom do 250 W a asistenciou do 25 km/h',
    mode: 'zdielana_mobilita',
    modeLabel: 'Individuálna mikromobilita',
    coverage: 'Mestá a prímestské cyklotrasy',
    priceIndication: 'Prenájom od 39 € / mes. alebo vlastný e-bicykel',
    description:
      'Bicykel s pomocným motorčekom do 250 W, ktorý sa odpája pri 25 km/h, nevyžaduje vodičské oprávnenie. Poskytuje nezávislosť pri dochádzaní do 15 km.',
    legalTip: 'Pri iných elektrických vozidlách si overte ich kategóriu, potrebné oprávnenie a rozsah prípadného zákazu v rozhodnutí.',
  },
  {
    id: 'tr-carpool',
    name: 'Organizované spolujazdy do zamestnania (BlaBlaCar / firemný carpooling)',
    mode: 'zdielana_mobilita',
    modeLabel: 'Zdieľaná mobilita',
    coverage: 'Medzimestské trasy a priemyselné parky SR',
    priceIndication: 'Príspevok na palivo cca 3 € – 12 € / jazda',
    description:
      'Pravidelné spolujazdy s kolegami z rovnakej zmeny alebo na diaľničných ťahoch (BA–TT–NR–ZA–KE) znižujú časovú stratu oproti prestupom.',
    legalTip: 'Dohodnite si pravidelný rozpis týždeň vopred pre spoľahlivý príchod do práce.',
  },
];
