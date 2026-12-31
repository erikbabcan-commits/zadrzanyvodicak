# Dokumentácia projektu `zadrzanyvodicak.sk`

> **Stav dokumentu:** aktuálny prehľad podľa reálneho stavu repozitára (december 2026)  
> **Prevádzkovateľ:** EB-EU s. r. o. (detaily nižšie)  
> **Platby:** v kóde ani v konfigurácii nasadenia nie je žiadna platobná brána (overené 31. 12. 2026 v `src/`, `api/`, `package.json` a `vercel.json`). Stripe je zámer: zapojí sa až po kontrole advokátom. Účet Stripe sa z repozitára overiť nedá.

---

## 1. O čom je projekt a na čo má slúžiť

**`zadrzanyvodicak.sk`** je nezávislá slovenská digitálna platforma pre vodičov, ktorým bol (alebo hrozí, že bude) zadržaný vodičský preukaz. **Portál nie je súčasťou Policajného zboru SR ani Ministerstva vnútra SR.**

### Hlavné ciele platformy
1. **Rýchla orientácia v strese:** previesť vodiča krok za krokom tým, čo sa deje po zadržaní vodičského preukazu (§ 70, § 71 zákona č. 8/2009 Z. z., § 289 Trestného zákona), aké lehoty a náklady môže očakávať.
2. **Praktické podklady na jednom mieste:** umožniť vodičovi pripraviť si základné žiadosti a návrhy podaní do PDF (9–19 €) s jasným oddelením všeobecných vzorov od individuálnej právnej pomoci.
3. **Katalóg odborníkov:** umožniť vodičom bezplatne vyhľadať dopravných advokátov, dopravných psychológov, posudkových lekárov a autoškoly podľa kraja a poslať im dopyt.
4. **Asistovaná koordinácia prípadu:** ponúknuť platené balíky administratívnej koordinácie a prípravy podkladov (49 € / 99 €).
5. **Osobný priestor „Môj prípad“:** udržať časovú os, pripomienky, uložené dokumenty a odoslané dopyty na jednom mieste (lokálne v prehliadači alebo po prihlásení cez Google synchronizované v cloude).
6. **Prevencia a verejnoprospešná vrstva („Druhý štart za volantom“):** bezplatný krízový návod, kalkulačka zostatkového alkoholu, vzdelávací kvíz a nasmerovanie pre vodičov v hmotnej tiesni.

### Prevádzkovateľ projektu (údaje z verejných registrov)

| Údaj | Hodnota |
| :--- | :--- |
| Obchodné meno | **EB-EU s. r. o.** |
| Sídlo | Kukučínova 22, 974 01 Banská Bystrica |
| IČO | `51226511` |
| DIČ | `2120638003` |
| DPH status | **Nie je platcom DPH** *(pri používaní zahraničných služieb ako Stripe / Google Cloud overiť povinnosť registrácie podľa § 7a zák. o DPH)* |
| Právna forma | Spoločnosť s ručením obmedzeným (s. r. o.) |
| Dátum vzniku | 30. november 2017 |
| Štatutárny orgán (konateľ) | Erik Babčan |
| Registrový súd, oddiel, vložka | Okresný súd Banská Bystrica, Oddiel: `Sro`, Vložka číslo: `49430/S` |
| Evidovaná hlavná činnosť (SK NACE) | Činnosti súvisiace s krajinnou úpravou *(pozri upozornenie v sekcii pre právnika)* |
| Kontaktný e-mail pre zákazníkov | `support@vorkei.com` |
| Kontaktný telefón | `+421 907 309 130` |

---

## 2. Prehľad modulov a stránok (podľa reálneho stavu kódu)

| Trasa (URL) | Modul | Účel | Cena / model |
| :--- | :--- | :--- | :--- |
| `/` | Domovská stránka | Vstupný rozcestník a vysvetlenie hodnoty platformy | Bezplatné |
| `/kalkulacka` | Kalkulačka vrátenia VP | Orientačné vyhodnotenie situácie, lehôt, povinných vyšetrení a nákladov (sprievodca v 6 krokoch alebo úplný formulár) | Bezplatné |
| `/alkohol-kalkulacka` | Kalkulačka zostatkového alkoholu | Konzervatívny Widmarkov model odbúravania alkoholu s bezpečnostným upozornením | Bezplatné |
| `/dokumenty` | Generátor žiadostí a odvolaní | Živý náhľad a export do PDF pre 4 šablóny podaní + bezplatný dopyt na nezávislého advokáta | 9–19 € (advokát účtuje samostatne) |
| `/odbornici` | Katalóg odborníkov | Filtrovanie podľa kategórie (advokát, psychológ, lekár, autoškola), kraja a dostupnosti pre nízkopríjmových + odoslanie dopytu | Bezplatné pre vodiča; odborníci 0 / 49 / 99 € mesačne |
| `/sluzby` | Kompletný servis | Dva balíky asistencie a objednávkový formulár | 49 € / 99 € (bez služieb advokáta) |
| `/druhy-start` | Druhý štart za volantom | Bezplatný 5-krokový checklist po zadržaní VP, preventívny kvíz (4 otázky), pomoc pri nízkom príjme a balík bannerov na stiahnutie | Bezplatné (CSR / prevencia) |
| `/poradna` a `/poradna/:slug` | SEO poradňa | 8 odborných článkov (alkohol, § 289 TZ, § 71, 1/2 zákazu, psychotesty, 3× a dosť, exekúcia, zostatkový alkohol) | Bezplatné (akvizícia) |
| `/riesenia` | Doplnkové riešenia (P2) | Na čo sa pozerať pri výbere alkohol testera, preskúšanie v autoškolách a legálna náhradná doprava | Orientačné, zatiaľ bez partnerov a affiliate odkazov |
| `/moj-pripad` | Môj prípad | Súkromná aplikácia: časová os, vlastné pripomienky, archív dokumentov, dopyty, objednávky, JSON záloha/obnova, Google prihlásenie | Bezplatné |
| `/admin` | Administrácia | Správa dopytov z matchingu a objednávok balíkov, zmena stavov, CSV export (len pre overený admin účet, `noindex`) | Interný nástroj |

Kontrola podania advokátom (orientačne 35 €) nie je produktom EB-EU s. r. o. Cenu určuje, účtuje a prijíma priamo advokát a k sumám portálu sa nepripočítava.

### 4 šablóny v generátore dokumentov (`/dokumenty`)

| ID šablóny | Názov | Právny základ | Cena | Kontrola advokátom |
| :--- | :--- | :--- | :--- | :--- |
| `return_unpaid_fine_71` | Žiadosť o vrátenie VP po zaplatení blokovej pokuty | § 71 ods. 2, 4–8 zák. č. 8/2009 Z. z. | 9 € | Nie (všeobecný vzor) |
| `return_after_ban_70` | Žiadosť o vrátenie VP po uplynutí zákazu činnosti | § 70, § 91–92 zák. č. 8/2009 Z. z. | 12 € | Nie (všeobecný vzor) |
| `waiver_half_ban_14` | Žiadosť o upustenie od zvyšku zákazu činnosti (po 1/2 trestu) | § 14 ods. 3 zák. č. 372/1990 Zb. / § 69 TZ | 15 € | Odporúčaná |
| `appeal_retention_decision_70` | Odvolanie proti rozhodnutiu o zadržaní VP | § 70 ods. 7 zák. č. 8/2009 Z. z. + Správny poriadok | 19 € | Odporúčaná |

---

## 3. Obchodný model a platby

- **Akvizičná a bezplatná vrstva:** SEO poradňa, obe kalkulačky, Druhý štart, Môj prípad.
- **Priamy B2C príjem (plánovaný cez Stripe až po kontrole advokátom, dnes sa na webe nič neúčtuje):**
  - Generované PDF vzory podaní: **9 € / 12 € / 15 € / 19 €** (plánovaná jednorazová platba; uloženie, tlač a kopírovanie dnes fungujú bez platby).
  - Kontrola podania advokátom sem nepatrí: orientačne 35 €, platí sa priamo advokátovi.
  - Balíky Kompletný servis: **49 €** (*Štandardný sprievodca*) a **99 €** (*Kompletný servis*); formulár odosiela iba nezáväznú objednávku.
- **B2B / partnerská vrstva (mimo priamej platby na webe):**
  - Pevné predplatné odborníkov za prezentáciu: 0 / 49 / 99 € mesačne, bez provízií a bez platby za klienta.
  - Dopyty vodičov na odborníkov sú vždy bezplatné.
  - Partnerské/affiliate porovnania v sekcii `/riesenia` (alkohol testery, náhradná doprava).

---

## 4. Technická architektúra, dáta a bezpečnosť

### Technologický stack
- **Frontend:** Angular 21 (standalone komponenty, signals), Tailwind CSS 4, Angular Material ikony.
- **SSR / Prerendering:** `@angular/ssr` + Express 5 (`src/server.ts`), prerenderovaných 19 statických trás, dynamický `sitemap.xml` a `robots.txt`.
- **PWA:** manifest (`public/manifest.webmanifest`), service worker (`public/sw.js`), offline režim pre uložené dáta v module Môj prípad.
- **Backend / Cloud:** Firebase Authentication (Google Sign-In) + Cloud Firestore (`firebase-applet-config.json`, projekt `cosy-app-cc1a6`).
- **Hosting:** Vercel (`vercel.json` s bezpečnostnými hlavičkami `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, `X-Robots-Tag: noindex, nofollow` pre `/admin`).
- **AI / env premenné:** portál nepoužíva žiadny AI model a závislosť `@google/genai` bola odstránená. `GEMINI_API_KEY` v `.env.example` je pozostatok z AI Studia a netreba ho nastavovať. `src/server.ts` číta `APP_URL`, `api/dopyt.ts` číta premenné `SMTP_*`.

### Dátový model (Firestore — 4 kolekcie)

| Kolekcia | Účel | Citlivosť údajov |
| :--- | :--- | :--- |
| `/users/{userId}` | Profil vodiča, aktívne vstupy/výsledky kalkulačky, časová os, pripomienky, checklist | Vysoká (priestupok/alkohol/údaje o prípade) |
| `/users/{userId}/documents/{docId}` | Vygenerované žiadosti a odvolania (meno, dátum narodenia, adresa, č. VP, spis. zn., text) | Veľmi vysoká (PII + právne podanie) |
| `/inquiries/{inquiryId}` | Dopyty odoslané odborníkom z `/odbornici` alebo z `/dokumenty` | Vysoká (kontaktné údaje + klasifikácia prípadu) |
| `/serviceOrders/{orderId}` | Objednávky balíkov 49 € / 99 € | Vysoká (kontaktné údaje + zhrnutie prípadu) |

*(Poznámka: bez prihlásenia sa údaje ukladajú len lokálne do `localStorage` pod kľúčom `zadrzanyvodicak_case_state_v1`. Dopyty a nezáväzné objednávky navyše vždy odošle funkcia `api/dopyt.ts` e-mailom na `support@vorkei.com`; potrebuje `SMTP_USER` a `SMTP_PASS` vo Verceli.)*

### Bezpečnostné pravidlá (`firestore.rules` + `security_spec.md`)
- **Default deny:** všetko mimo definovaných ciest je zamietnuté.
- **Overený e-mail:** všetky zápisy vyžadujú `request.auth.token.email_verified == true`.
- **Izolácia PII:** `/users/{userId}` a `/users/{userId}/documents/{docId}` číta a zapisuje výlučne vlastník (`request.auth.uid == userId`).
- **Anti-privilege escalation:** používateľ si môže nastaviť len `role == 'driver'`, rolu ani `uid` nemôže meniť.
- **Admin prístup:** iba `request.auth.token.email == 'erikbabcan@gmail.com'` s `email_verified == true` alebo záznam v `/admins/{uid}`.
- **Integrita:** serverový `createdAt`/`updatedAt` (`request.time`), nemenné `uid`/`id`/`createdAt`, limity veľkosti polí a políčko `status` v konečnom stave (`Vybavený` / `Dokončená`) môže meniť iba admin.

---

## 5. Technický a prevádzkový stav pred ostrým spustením

Veci, ktoré **nie sú právna práca**, ale treba ich dokončiť pred spustením:
- [ ] Po súhlase advokáta integrovať reálne platby cez **Stripe** (Checkout / Payment Intents + webhooky) a napojiť ich na sprístupnenie PDF / evidenciu zaplatenej objednávky.
- [ ] Napojiť automatické **fakturovanie** a potvrdenia objednávok e-mailom (pre Stripe platby).
- [x] Odmena advokáta sa nepripočítava k sumám portálu.
- [x] Ukážkové profily sú odstránené zo `SPECIALISTS_CATALOG` (`src/app/core/legal-data.ts`).
- [ ] Doplniť skutočných odborníkov so súhlasom na zverejnenie a overeným zápisom v registri.
- [ ] Skontrolovať, že je doména `zadrzanyvodicak.vorkei.com` vo Firebase Auth *Authorized domains* a nastaviť `APP_URL`.
- [ ] Pridať do UI pätičky/hlavičky odkazy na nové právne stránky (VOP, GDPR, Cookies, Reklamačný poriadok, Kontakt/Impressum) hneď po ich dodaní právnikom.

---

---

# 6. SEKCIA PRE PRÁVNIKA — Čo vyžadujeme, vytvoriť a skontrolovať

> **Účel tejto sekcie:** priame, stručné a kompletné zadanie pre advokátsku kanceláriu.  
> **Prevádzkovateľ:** **EB-EU s. r. o.**, Kukučínova 22, 974 01 Banská Bystrica, Okresný súd Banská Bystrica, Oddiel: `Sro`, Vložka číslo: `49430/S`, IČO: `51226511`, DIČ: `2120638003` *(nie je platcom DPH)*, konateľ: Erik Babčan, kontakt: `support@vorkei.com`, `+421 907 309 130`.  
> **Platby:** online platby zatiaľ nie sú zapojené. Po vašej kontrole plánujeme **Stripe** (karta / digitálne peňaženky za vzory a balíky).

## 6.1 Kontext a kľúčové pravidlo (červená čiara)

Portál `zadrzanyvodicak.sk` je **digitálny nástroj, informačný portál a sprostredkovateľ kontaktu**.  
EB-EU s. r. o. **nie je advokátska kancelária** a **nesmie neoprávnene poskytovať právne služby** v rozpore so zákonom č. 586/2003 Z. z. o advokácii.

Potrebujeme nastaviť model fungovania, texty a zmluvy tak, aby boli:
1. **100 % v súlade so slovenským právom a právom EÚ**,
2. jasne oddelené administratívne vzory/koordinácia (EB-EU s. r. o.) od individuálnych právnych služieb (partnerskí advokáti zapísaní v SAK),
3. právne bezpečné pri **online platbách cez Stripe** a pri **spracúvaní citlivých údajov** (alkohol, priestupky, trestné činy, zdravotné/psychologické vyšetrenia).

---

## 6.2 Čo má právnik VYTVORIŤ (nové dokumenty)

| # | Dokument | Čo presne má riešiť | Priorita |
| :--- | :--- | :--- | :--- |
| **1** | **Všeobecné obchodné podmienky (VOP)** | B2C vzťah s EB-EU s. r. o. podľa zák. č. 108/2024 Z. z. o ochrane spotrebiteľa: predmet služby (všeobecné PDF vzory 9–19 €, administratívna koordinácia 49/99 €), proces objednávky, platba cez **Stripe**, dodanie digitálneho obsahu, jasné oddelenie toho, kto poskytuje/fakturuje advokátsku kontrolu, vylúčenie garancie výsledku konania pred PZ/súdom, ukončenie a riešenie sporov. | **Blokujúce** |
| **2** | **Poučenie o odstúpení od zmluvy + formulár** | 14-dňová lehota na odstúpenie od zmluvy uzavretej na diaľku + právne čistá **výnimka pre okamžite sprístupnený digitálny obsah (PDF vzor)** a začatú službu (povinný predchádzajúci výslovný súhlas zákazníka a vyhlásenie o strate práva na odstúpenie — presné znenie checkboxu pred platbou v Stripe). | **Blokujúce** |
| **3** | **Reklamačný poriadok + ARS / ODR** | Postup reklamácie nefunkčného súboru, chybného generovania alebo nedodanej koordinácie, lehoty vybavenia, vrátenie platieb cez Stripe (refund / chargeback pravidlá), povinné údaje o orgáne dozoru (SOI) a alternatívnom riešení sporov (ARS). | **Blokujúce** |
| **4** | **Zásady ochrany osobných údajov (GDPR)** | Kompletná informačná povinnosť podľa GDPR (čl. 13/14) a zák. č. 18/2018 Z. z.: zoznam spracúvaných údajov (vrátane **osobitných kategórií podľa čl. 9** a **údajov o porušeniach/trestných činoch podľa čl. 10 GDPR**), právny základ, lehoty uchovávania, príjemcovia (**Google/Firebase**, **Stripe**, partnerskí advokáti/psychológovia/lekári/autoškoly), prenos údajov do tretích krajín (SCC / EU-US DPF), práva dotknutej osoby, ukladanie v `localStorage`. | **Blokujúce** |
| **5** | **Cookie politika + texty súhlasov (checkboxy)** | Krátka cookie/localStorage politika a presné texty zaškrtávacích políčok: (a) objednávka a súhlas s VOP/GDPR, (b) strata práva na odstúpenie pri digitálnom obsahu, (c) odoslanie citlivých údajov vybranému partnerovi (advokát/psychológ/lekár/autoškola), (d) dobrovoľný marketingový súhlas (ak bude). | **Blokujúce** |
| **6** | **Právne vymedzenie / Disclaimer** | Presné finálne znenia upozornení pre: (a) pätku webu, (b) kalkulačku vrátenia VP, (c) kalkulačku zostatkového alkoholu (nulová zodpovednosť pri vedení vozidla), (d) generátor dokumentov, (e) projekt Druhý štart za volantom. | **Blokujúce** |
| **7** | **Povinné údaje prevádzkovateľa (Impressum)** | Finálny blok údajov EB-EU s. r. o. na web (obchodné meno, sídlo, IČO, DIČ, poznámka „Nie sme platcami DPH“, zápis v ORSR: Okresný súd Banská Bystrica, Oddiel: Sro, Vložka č. 49430/S, kontakt, orgán dozoru SOI). | **Blokujúce** |
| **8** | **Zmluva o spolupráci s advokátmi (B2B)** | Právny rámec spolupráce s nezávislými advokátmi/AK v katalógu a pri balíku 99 € / kontrole podania: **striktne v súlade so zákonom o advokácii a Advokátskym poriadkom SAK** (najmä posúdiť model odmeňovania — zákaz nedovolenej odmeny za získanie klienta, mlčanlivosť, konflikt záujmov, fakturácia priamo advokátom vs. cez EB-EU). | **Blokujúce** |
| **9** | **Zmluva s ostatnými partnermi (B2B)** | Vzorová zmluva pre dopravných psychológov, posudkových lekárov a autoškoly (podmienky uvedenia v katalógu, odovzdávanie leadov, GDPR ochrana údajov, zodpovednosť za odborné služby, zákaz klamavých tvrdení). | **Vysoká** |
| **10** | **Zásady partnerských / affiliate odporúčaní** | Jednoduché právne označenie a pravidlá pre sekciu `/riesenia` (alkohol testery, náhradná doprava — súlad so zákonom o reklame a transparentnosť provízií). | **Stredná** |
| **11** | **DPIA posúdenie + zoznam spracovateľov (DPA)** | Posúdenie, či je vzhľadom na rozsah údajov podľa čl. 9/10 GDPR potrebné DPIA, a overenie DPA zmlúv s **Google Firebase** a **Stripe**. | **Vysoká** |

---

## 6.3 Čo má právnik SKONTROLOVAŤ v existujúcom projekte

Prosíme o písomnú revíziu nasledujúcich častí (s vyznačením rizika: **blokujúce** / **odporúčané**):

1. **Predmety podnikania EB-EU s. r. o. (ORSR / Živnostenský register):**
   - Verejne evidovaná hlavná činnosť (SK NACE) je *„Činnosti súvisiace s krajinnou úpravou“*.
   - **Skontrolovať:** či má spoločnosť zapísané príslušné voľné živnosti pre prevádzku webového portálu, reklamné/marketingové služby, sprostredkovanie služieb, spracovanie údajov, administratívne služby a tvorbu/predaj digitálnych šablón. Ak nie, uviesť presný zoznam živností na doplnenie.
   - **Skontrolovať:** EB-EU s. r. o. **nie je platcom DPH** — overiť režim fakturácie cez Stripe (najmä prípadnú povinnosť registrácie podľa § 7a zák. o DPH kvôli prijímaniu služieb zo zahraničia, napr. Stripe / Google Cloud / Firebase, alebo predaj mimo SR).
2. **Hranica výkonu advokácie a fakturačný model:**
   - **Skontrolovať:** popis balíkov **49 €** a **99 €** (iba organizačno-technická asistencia, bez advokáta) a informáciu o samostatnej kontrole advokátom (orientačne 35 €).
   - Potvrdiť zvolený model: odmenu účtuje a prijíma priamo advokát, EB-EU s. r. o. z nej nič neprijíma. Potvrdiť aj predplatné odborníkov 0 / 49 / 99 €.
3. **4 šablóny dokumentov** (`src/app/core/legal-data.ts` -> `DOCUMENT_TEMPLATES` a `src/app/pages/documents.ts` -> `renderedDocumentBody`):
   - **Skontrolovať:** vecnú a legislatívnu správnosť citovaných paragrafov, povinných náležitostí podania a upozornení na lehoty/prílohy pre rok 2026.
   - **Skontrolovať:** či texty jasne odlišujú všeobecný vzor od individuálnej právnej rady a neobsahujú nesprávne automatické tvrdenia.
4. **Kalkulačka vrátenia VP** (`src/app/core/case-state.ts`, `src/app/pages/calculator.ts`):
   - **Skontrolovať:** klasifikácie (`priestupok` / `trestny_cin` / `administrativne_zadrzanie`), podmienky pre § 70, § 71, § 91 ods. 4, § 289 TZ a § 14 / § 69, orientačné rozsahy nákladov a presnosť formulácií.
5. **Kalkulačka zostatkového alkoholu** (`src/app/pages/alcohol-calculator.ts`):
   - **Skontrolovať:** dostatočnosť bezpečnostného a právneho vylúčenia zodpovednosti (aby si používateľ nemohol uplatňovať nárok zo škody alebo trestu pri spoliehaní sa na výpočet).
6. **Odborný obsah a kvíz** (`src/app/core/seo-content.ts` — 8 článkov poradne; `src/app/core/legal-data.ts` — `SECOND_START_CHECKLIST` a `PREVENTION_QUIZ_QUESTIONS`):
   - **Skontrolovať:** aktuálnosť citácií zákonov (zák. č. 8/2009 Z. z., zák. č. 372/1990 Zb., zák. č. 300/2005 Z. z., Exekučný poriadok) a neprítomnosť zavádzajúcich/absolútnych tvrdení.
7. **Katalóg odborníkov** (`src/app/core/legal-data.ts` -> `SPECIALISTS_CATALOG`):
   - **Skontrolovať / upozorniť:** ukážkové mená a registračné čísla boli odstránené. Doplniť možno iba reálnych odborníkov so súhlasom na zverejnenie údajov (riziko nekalej súťaže, klamlivej reklamy a zásahu do práv).
8. **Používanie názvov a ochrana pred zámenou s štátnymi orgánmi:**
   - **Skontrolovať:** či vizuál, názov domény, logo a texty nespôsobujú zameniteľnosť s Policajným zborom SR, MV SR alebo portálom Slovensko.sk.
9. **Ochrana osobných údajov v reálnom toku dát:**
   - **Skontrolovať:** rozsah zbieraných polí v `/dokumenty`, `/odbornici`, `/sluzby`, `/moj-pripad` (zásada minimalizácie), prístup správcu (`/admin`, export do CSV) a nastavenie mazania/exportu údajov používateľa (právo na výmaz a prenosnosť).
10. **Cenové údaje a spotrebiteľské náležitosti:**
    - **Skontrolovať:** konečné ceny s jasnou informáciou, že EB-EU s. r. o. nie je platcom DPH, a splnenie informačných povinností pred kliknutím na tlačidlo *„Objednať s povinnosťou platby“*.

---

## 6.4 Očakávaný výstup od právnika

Od právnika prosíme dodať:
1. **Hotové finálne texty na vloženie na web** (`.docx` alebo `.md`) pre dokumenty č. 1–7 a č. 10 zo sekcie 6.2.
2. **Finálne B2B zmluvné vzory** (dokumenty č. 8 a 9).
3. **Krátky revízny report** k bodom 1–10 zo sekcie 6.3 rozdelený na:
   - *Blokujúce chyby* (nutné opraviť pred spustením),
   - *Odporúčané úpravy* (vhodné zapracovať),
   - *Zoznam živností/zmien do ORSR*, ak treba niečo doplniť pre EB-EU s. r. o.
4. **DPA / DPIA stanovisko** k Firebase (Google) a **Stripe** (bod 11).
5. **Presné znenie súhlasových checkboxov** do formulárov (najmä pred platbou cez Stripe a pred odoslaním dopytu partnerovi).
6. **Dátum revízie** a odporúčanú periodicitu kontroly (napr. pri novele zákona č. 8/2009 Z. z. alebo Trestného zákona).
