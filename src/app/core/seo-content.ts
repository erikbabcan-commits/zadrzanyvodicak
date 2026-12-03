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
    lead: 'Ak policajná dychová skúška ukáže hodnotu pod 0,48 mg/l etanolu (približne do 0,99 ‰), udalosť sa na Slovensku neposudzuje ako trestný čin, ale ako závažný dopravný priestupok v správnom konaní. Aj tu však hrozí zákaz činnosti, pokuta a povinné odborné poradenstvo.',
    warningNote:
      'Na Slovensku platí prísna nulová tolerancia alkoholu za volantom. Správny orgán posudzuje každý prípad individuálne a výsledok konania nemožno vopred zaručiť.',
    sections: [
      {
        heading: 'Čo sa deje prvých 15 dní po kontrole',
        paragraphs: [
          'Policajt vám priamo na mieste odoberie vodičský preukaz a vydá písomné potvrdenie o jeho zadržaní. V prípade alkoholu sa povolenie na ďalšiu dočasnú jazdu neudeľuje — od momentu kontroly nesmiete sadnúť za volant.',
          'Zadržaný preukaz hliadka najneskôr nasledujúci pracovný deň odovzdá príslušnému okresnému dopravnému inšpektorátu (ODI), ktorý spravidla do 15 dní vydá formálne rozhodnutie o zadržaní vodičského preukazu podľa § 70 ods. 4 zákona č. 8/2009 Z. z.',
        ],
      },
      {
        heading: 'Orientačná výška pokuty a dĺžka zákazu činnosti',
        paragraphs: [
          'V riadnom správnom konaní za vedenie vozidla pod vplyvom alkoholu do 1 promile zákon pripúšťa pokutu od 150 € do 800 € a zákaz činnosti viesť motorové vozidlá až do 3 rokov. V praxi pri prvom priestupku bez dopravnej nehody býva zákaz ukladaný najčastejšie v rozsahu 6 až 18 mesiacov.',
        ],
        bullets: [
          'Pokuta sa ukladá s prihliadnutím na nameranú hodnotu, doterajšiu kartu vodiča a okolnosti skutku.',
          'Zaplatenie uloženej pokuty v lehote je nevyhnutnou podmienkou pre neskoršiu žiadosť o upustenie od zvyšku zákazu po polovici trestu.',
          'Pri pochybnostiach o priebehu merania je kľúčová 15-dňová lehota na prípadné odvolanie.',
        ],
      },
      {
        heading: 'Povinné vyšetrenia pred návratom za volant',
        paragraphs: [
          'Pri zadržaní pre alkohol zákon č. 8/2009 Z. z. (§ 91) vyžaduje preskúmanie zdravotnej spôsobilosti, preskúmanie psychickej spôsobilosti a absolvovanie odborného poradenstva u akreditovaného dopravného psychológa.',
          'Odborné poradenstvo prebieha v niekoľkých sedeniach rozložených do viacerých týždňov, preto odporúčame objednať sa najmenej 6 až 8 týždňov pred plánovaným termínom vrátenia preukazu.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Môžem požiadať o skrátenie zákazu činnosti na polovicu?',
        answer:
          'Áno. Podľa § 14 ods. 3 zákona o priestupkoch možno najskôr po uplynutí polovice uloženej doby zákazu požiadať správny orgán o upustenie od výkonu jeho zvyšku, ak ste uhradili pokutu a preukážete, že ďalší výkon sankcie už nie je potrebný.',
      },
      {
        question: 'Musím robiť nové skúšky v autoškole?',
        answer:
          'Pri zákaze činnosti kratšom ako 2 roky sa preskúšanie odbornej spôsobilosti (testy a jazda) spravidla nevyžaduje, pokiaľ nejde o opakované závažné priestupky alebo osobitné rozhodnutie dopravného inšpektorátu.',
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
    lead: 'Nameranie hodnoty od 0,48 mg/l etanolu vo vydychovanom vzduchu (približne 1,00 ‰ v krvi) alebo odmietnutie vyšetrenia na zistenie návykovej látky napĺňa skutkovú podstatu prečinu ohrozenia pod vplyvom návykovej látky podľa § 289 Trestného zákona.',
    warningNote:
      'Ide o trestné konanie so zápisom do registra trestov. Všeobecné internetové vzory v trestnej veci nenahrádzajú individuálnu obhajobu dopravným advokátom.',
    sections: [
      {
        heading: 'Superrýchle konanie a prvé hodiny po zadržaní',
        paragraphs: [
          'Pri zistení alkoholu nad 1 promile policajti vodiča zvyčajne obmedzia na osobnej slobode a umiestnia do cely policajného zaistenia (CPZ) do vytriezvenia a vykonania prvotných úkonov. V mnohých prípadoch prebieha tzv. superrýchle konanie (§ 204 Trestného poriadku), kde sudca rozhoduje trestným rozkazom do 48 hodín.',
          'Vodič má od prvého momentu právo zvoliť si obhajcu a poradiť sa s ním pred podaním výpovede. Unáhlené vyjadrenie bez znalosti spisového materiálu môže zhoršiť procesnú pozíciu.',
        ],
      },
      {
        heading: 'Aké tresty súd ukladá pri § 289 TZ',
        paragraphs: [
          'Trestný zákon pri prvom skutku spravidla umožňuje uloženie peňažného trestu, podmienečného trestu odňatia slobody (so skúšobnou dobou) a takmer vždy aj trestu zákazu činnosti viesť motorové vozidlá na 1 až 10 rokov.',
        ],
        bullets: [
          'Odsúdenie za prečin sa zapisuje do registra trestov, kým nedôjde k zahladeniu odsúdenia.',
          'Proti trestnému rozkazu možno podať odpor v lehote 8 dní od jeho doručenia — odpor vždy konzultujte s advokátom.',
          'Po výkone polovice trestu zákazu činnosti možno požiadať súd o podmienečné upustenie podľa § 69 Trestného zákona.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Je odmietnutie dychovej skúšky miernejšie ako nafúkanie nad 1 promile?',
        answer:
          'Nie. Podľa § 289 ods. 2 Trestného zákona sa odmietnutie podrobiť sa vyšetreniu na zistenie návykovej látky posudzuje rovnako prísne ako jazda v stave vylučujúcom spôsobilosť (nad 1 ‰) a súdy ho spravidla hodnotia bez poľahčujúcich okolností.',
      },
      {
        question: 'Kedy môžem požiadať súd o vrátenie vodičského preukazu po polovici trestu?',
        answer:
          'Až po reálnom uplynutí polovice doby zákazu (do ktorej sa započítava aj doba zadržania VP od dňa kontroly). K žiadosti je vhodné doložiť doklad o zaplatení peňažného trestu a potvrdenie o absolvovaní odborného poradenstva.',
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
      'Ak vám policajt zadržal vodičský preukaz podľa § 71 len preto, že ste nemali peniaze na zaplatenie blokovej pokuty, po úhrade do 15 dní vám ho bezodkladne vrátia.',
    category: 'pokuty',
    categoryLabel: 'Pokuty & exekúcie',
    legalBasis: '§ 71 ods. 1 až 3 zákona č. 8/2009 Z. z.',
    readTimeMinutes: 4,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Zadržanie vodičského preukazu podľa § 71 nie je zákazom činnosti. Slúži len ako dočasné zabezpečenie úhrady blokovej pokuty, s ktorou ste na mieste súhlasili, ale nemali ste pri sebe dostatočnú hotovosť alebo funkčnú platobnú kartu.',
    warningNote:
      'Ak pokutu neuhradíte v zákonnej lehote 15 dní, dopravný inšpektorát ju začne vymáhať a vrátenie preukazu sa zbytočne skomplikuje.',
    sections: [
      {
        heading: 'Presný 3-krokový postup vrátenia podľa § 71',
        paragraphs: [
          'Pri kontrole vám policajt vydá blok na pokutu nezaplatenú na mieste a potvrdenie o zadržaní vodičského preukazu. V potvrdení zvyčajne vyznačí povolenie na ďalšiu jazdu na území SR po dobu 15 dní.',
        ],
        bullets: [
          'Krok 1: Uhradíte celú sumu pokuty (poštovým poukazom alebo bankovým prevodom so správnym variabilným symbolom) najneskôr do 15 dní.',
          'Krok 2: Pripravíte krátku písomnú žiadosť o vrátenie vodičského preukazu podľa § 71 ods. 2 a priložíte doklad o zaplatení.',
          'Krok 3: Dostavíte sa na príslušný okresný dopravný inšpektorát — po overení úhrady vám preukaz bezodkladne vydajú späť.',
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
    lead: 'Po uplynutí polovice uloženej doby zákazu činnosti viesť motorové vozidlá umožňuje slovenská legislatíva požiadať orgán, ktorý zákaz uložil (dopravný inšpektorát alebo súd), o podmienečné upustenie od výkonu zvyšku zákazu.',
    warningNote:
      'Na upustenie od zvyšku zákazu neexistuje automatický právny nárok — orgán posudzuje kvalitu odôvodnenia, úhradu pokuty a bezúhonnosť počas zákazu.',
    sections: [
      {
        heading: 'Od akého dňa sa počíta polovica zákazu',
        paragraphs: [
          'Do doby výkonu zákazu činnosti sa spravidla započítava aj doba, počas ktorej vám bol vodičský preukaz zadržaný ešte pred právoplatnosťou rozhodnutia (ak vám nebola povolená jazda). Žiadosť má zmysel podávať najskôr v deň uplynutia presnej polovice zákazu.',
        ],
      },
      {
        heading: 'Čo zvyšuje presvedčivosť žiadosti',
        paragraphs: [
          'Z praxe dopravných inšpektorátov a súdov vyplýva, že formálna dvojriadková žiadosť bez príloh má podstatne nižšiu úspešnosť než dôkladne zdokumentované podanie.',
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
          'Správny orgán alebo súd takúto predčasnú žiadosť spravidla zamietne pre nesplnenie zákonnej časovej podmienky. Vždy overte presný dátum v našej kalkulačke.',
      },
      {
        question: 'Koľko trvá rozhodnutie o upustení od zvyšku zákazu?',
        answer:
          'V správnom konaní je všeobecná lehota 30 dní (v zložitejších veciach do 60 dní). Na súde závisí termín verejného zasadnutia alebo uznesenia od vyťaženosti konkrétneho okresného súdu (často 4 až 10 týždňov).',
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
          'Odborné poradenstvo pre vodičov (povinné najmä po alkohole alebo pri 3 závažných priestupkoch) pozostáva zo štyroch skupinových alebo individuálnych stretnutí v zákonom určených časových rozostupoch — spolu zvyčajne trvá 3 až 5 týždňov.',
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
          'Áno — a je to mimoriadne odporúčané. Ak poradenstvo dokončíte 2 až 4 týždne pred uplynutím zákazu (alebo pred polovicou zákazu), doklad priložíte priamo k žiadosti a nestratíte žiadne ďalšie týždne čakaním.',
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
    lead: 'Slovenský zákon pozná tzv. pravidlo trikrát a dosť. Ak držiteľ vodičského oprávnenia v posledných 12 mesiacoch trikrát závažným spôsobom poruší pravidlá cestnej premávky (napr. vysoká rýchlosť, červená, telefonovanie s nehodou, nezastavenie na Stopke), orgán Policajného zboru rozhodne o povinnom preskúmaní a doškoľovacom kurze.',
    warningNote:
      'Lehoty na splnenie uložených povinností sú záväzné — pri ich zmeškaní hrozí odobratie vodičského oprávnenia až do preukázania spôsobilosti.',
    sections: [
      {
        heading: 'Čo zahŕňa rozhodnutie pri 3 závažných priestupkoch',
        paragraphs: [
          'Orgán Policajného zboru nariadi držiteľovi vodičského oprávnenia podrobiť sa v určenej lehote doškoľovaciemu kurzu v autoškole, preskúmaniu zdravotnej spôsobilosti, preskúmaniu psychickej spôsobilosti a preskúšaniu odbornej spôsobilosti.',
        ],
        bullets: [
          'Doškoľovací kurz sa vykonáva v akreditovanej autoškole a zahŕňa teóriu pravidiel cestnej premávky aj praktické jazdy.',
          'Preskúšanie odbornej spôsobilosti pozostáva z elektronického testu MV SR a praktickej skúšky.',
          'Noví vodiči (do 2 rokov praxe) podliehajú prísnejšiemu režimu už pri dvoch závažných priestupkoch.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Počítajú sa do pravidla 3× a dosť aj drobné pokuty za parkovanie?',
        answer:
          'Nie. Do režimu § 91 ods. 3 sa započítavajú len porušenia pravidiel cestnej premávky závažným spôsobom taxatívne vymedzené v § 137 ods. 2 zákona č. 8/2009 Z. z.',
      },
    ],
    recommendedReason: 'serious_offense',
    recommendedDocumentId: 'return_after_ban_70',
  },
  {
    slug: 'exekucne-zadrzanie-vodicskeho-preukazu',
    title: 'Zadržanie vodičského preukazu exekútorom: Podmienky odblokovania a výživné',
    metaDescription:
      'Kedy môže súdny exekútor vydať príkaz na zadržanie vodičského preukazu a ako dosiahnuť jeho zrušenie cez splátkový kalendár alebo úhradu nedoplatku.',
    category: 'pokuty',
    categoryLabel: 'Pokuty & exekúcie',
    legalBasis: '§ 70 zákona č. 8/2009 Z. z. · § 179a Exekučného poriadku',
    readTimeMinutes: 4,
    updatedLabel: 'Aktualizované 2026',
    lead: 'Súdny exekútor môže vydať príkaz na zadržanie vodičského preukazu najmä pri vymáhaní dlžného výživného. Dopravný inšpektorát v takom prípade len vykonáva príkaz exekútora a sám o zrušení zadržania rozhodnúť nemôže.',
    warningNote:
      'Vodičský preukaz nesmie byť exekučne zadržaný tomu, koho príjmy sú priamo podmienené držbou vodičského preukazu (napr. vodič z povolania) — túto skutočnosť však treba exekútorovi bezodkladne preukázať.',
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
      'Žiadna online kalkulačka nemôže garantovať 0,00 ‰ v dychu. Jedinou spoľahlivou ochranou pred rannou kontrolou je kvalitný kalibrovaný elektrochemický alkohol tester.',
    sections: [
      {
        heading: 'Biologický limit odbúravania (0,10 – 0,15 ‰ za hodinu)',
        paragraphs: [
          'Pečeň metabolizuje čistý etanol stabilnou rýchlosťou približne 0,08 až 0,10 g na kilogram telesnej hmotnosti za hodinu. U priemerného muža (80 kg) to znamená pokles približne o 0,12 až 0,15 ‰ za hodinu, u ženy (65 kg) približne 0,10 až 0,12 ‰ za hodinu.',
          'Studená sprcha, silná káva, energetický nápoj ani výdatné raňajky rýchlosť odbúravania v pečeni nezrýchlia — len zamaskujú únavu a znižujú opatrnosť vodiča.',
        ],
      },
      {
        heading: 'Praktický príklad večera a ranného odchodu',
        paragraphs: [
          'Ak 80 kg muž vypije medzi 20:00 a polnocou 4 dvanásťstupňové pivá a dva poldecáky destilátu, vrcholná hladina sa môže pohybovať okolo 1,30 ‰. Úplné odbúranie na 0,00 ‰ trvá približne 10 až 12 hodín — o 7:00 ráno môže stále nafúkať nad 0,20 mg/l (cca 0,40 ‰), čo znamená okamžité zadržanie vodičského preukazu.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Aký alkohol tester má zmysel kúpiť na rannú kontrolu?',
        answer:
          'Vyhnite sa lacným polovodičovým testerom za 20 €, ktoré rýchlo strácajú presnosť. Spoľahlivé sú výlučne testery s elektrochemickým (fuel-cell) senzorom s pravidelnou kalibráciou raz za 6 až 12 mesiacov.',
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
      'Pasívny bezkontaktný režim overí nulu do 3 sekúnd bez spotreby náustkov',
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
    legalTip: 'Vyhnete sa odťahu aj trestnému činu marenia výkonu úradného rozhodnutia.',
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
    legalTip: 'Pozor: Elektrické mopedy nad 25 km/h alebo bez pedálov vyžadujú skupinu AM — počas zákazu činnosti na nich nesmiete jazdiť!',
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
