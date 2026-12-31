# zadrzanyvodicak.sk

Independent Slovak web platform for drivers whose driving licence has been seized. It is not a law firm and not a state authority; all outputs are indicative.

Nezávislá slovenská platforma pre vodičov, ktorým bol zadržaný vodičský preukaz. Nie je advokátskou kanceláriou ani štátnym orgánom, všetky výstupy sú orientačné.

- **Live:** https://zadrzanyvodicak.vorkei.com
- **Operator:** EB-EU s. r. o., IČO 51226511
- **Contact:** support@vorkei.com

## Čo portál obsahuje

| Trasa | Čo robí |
| :--- | :--- |
| `/kalkulacka` | Kalkulačka vrátenia vodičského preukazu: orientačná lehota, povinné vyšetrenia a náklady |
| `/alkohol-kalkulacka` | Kalkulačka zostatkového alkoholu (Widmarkov model, konzervatívne) |
| `/dokumenty` | Vzory žiadostí a odvolaní do PDF (9–19 €), bez právnej pomoci |
| `/odbornici` | Katalóg advokátov, psychológov, lekárov a autoškôl podľa kraja, bezplatný dopyt |
| `/sluzby` | Organizačná asistencia (49 € a 99 €), bez služieb advokáta |
| `/druhy-start` | Bezplatný krízový sprievodca, preventívny kvíz a balík bannerov |
| `/poradna` | Sprievodcovia po zadržaní (§ 70, § 71, § 289 Trestného zákona a ďalšie) |
| `/moj-pripad` | Osobný priestor: časová os, pripomienky, dokumenty a dopyty (v prehliadači, po prihlásení cez Google v cloude) |

Online platby sú vypnuté. Objednávky a dopyty sú nezáväzné.

## Technológie

- Angular 21 (standalone komponenty, signály), SSR a statické vykreslenie stránok
- Tailwind CSS 4
- Firebase Authentication a Cloud Firestore (pravidlá v `firestore.rules`)
- Vercel: statický web a jedna serverless funkcia `api/dopyt.ts`, ktorá posiela dopyty e-mailom cez SMTP
- Vitest (testy cez `ng test`)

## Spustenie lokálne

Potrebné: Node.js 22 (rovnaká verzia beží na Verceli) a [Bun](https://bun.sh) 1.4 alebo novší (lockfile je `bun.lock`).

```bash
bun install
npm run dev        # http://localhost:3000
```

- Lokálna aplikácia sa pripája na **produkčnú Firebase databázu** (konfigurácia je v `firebase-applet-config.json`). Emulátory nie sú v projekte nastavené.
- Odosielanie dopytov (`api/dopyt.ts`) funguje len na nasadení vo Verceli, nie v `npm run dev`.

## Kontrola pred zmenou

```bash
npm run check
```

Spustí lint, typovú kontrolu API, testy a produkčné zostavenie. Rovnaká kontrola beží pri každom nasadení na Verceli.

## Premenné prostredia

Hodnoty nikdy necommitujte. Pre nasadenie na Verceli sa nastavujú v *Settings → Environment Variables*.

| Názov | Povinná | Účel |
| :--- | :---: | :--- |
| `SMTP_USER` | áno | Schránka, z ktorej sa posielajú dopyty |
| `SMTP_PASS` | áno | Heslo k tejto schránke |
| `SMTP_HOST` | nie | Predvolené `smtp.m1.websupport.sk` |
| `SMTP_PORT` | nie | Predvolené `465` |
| `APP_URL` | nie | Základná adresa pre absolútne odkazy v SSR |

Šablóna je v `.env.example`.

## Štruktúra

```
src/app/          Angular aplikácia: stránky (pages/), služby a dáta (core/)
api/              Vercel funkcia na odosielanie dopytov
public/           Ikony, bannery a logá na stiahnutie
docs/             Podklady pre advokáta a interné texty
firestore.rules   Pravidlá prístupu k databáze
vercel.json       Nastavenia nasadenia a hlavičky
```

Ďalšie podrobnosti: [`DOKUMENTACIA.md`](DOKUMENTACIA.md) (prehľad projektu a právny podklad) a [`security_spec.md`](security_spec.md) (bezpečnostné pravidlá).

## Licencia

Licencia zatiaľ nie je určená.

## Kontakt

support@vorkei.com
