import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import { RetentionReason } from '../core/legal-data';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="space-y-12 sm:space-y-16 pb-12 sm:pb-16">
      <!-- Hero Section (100dvh viewport-fitted on desktop, tablet & mobile) -->
      <section class="screen-dvh flex flex-col justify-center border-b border-[#E5E0D5] bg-[#FBF9F5] py-8 sm:py-12 lg:py-14">
        <div class="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <!-- Nezávislé vyhlásenie (unboxed metadata with · separators) -->
          <div class="mb-4 sm:mb-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <span class="font-semibold text-[#0F1D36]">Nezávislá slovenská právno-informačná platforma</span>
            <span aria-hidden="true">·</span>
            <span>Zákon č. 8/2009 Z. z. o cestnej premávke</span>
            <span aria-hidden="true">·</span>
            <span>Aktualizované pre rok 2026</span>
          </div>

          <div class="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <!-- Left 7 Cols: Editorial Proposition -->
            <div class="flex flex-col justify-between lg:col-span-7">
              <div>
                <h1 class="font-serif-editorial text-[clamp(1.85rem,4vw,3.5rem)] text-[#0F1D36] font-semibold tracking-tight leading-[1.12]">
                  Zadržali vám vodičský preukaz? Zistite presný zákonný postup od prvého dňa až po návrat za volant.
                </h1>
                <p class="mt-5 sm:mt-6 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-700">
                  Prevedieme vás lehotami podľa § 70, § 71 a § 289 Trestného zákona, vypočítame orientačné náklady a termín možného skrátenia zákazu po polovici trestu, pripravíme formálne písomné podania a prepojíme vás s overeným dopravným advokátom alebo psychológom.
                </p>
              </div>

              <div class="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                <a
                  routerLink="/kalkulacka"
                  class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#B45309] px-5 sm:px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#92400E]"
                >
                  <mat-icon class="text-[20px] shrink-0">calculate</mat-icon>
                  <span>Spustiť bezplatnú kalkulačku</span>
                </a>
                <a
                  routerLink="/moj-pripad"
                  class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-[#0F1D36]/20 bg-white px-5 py-3.5 text-sm font-semibold text-[#0F1D36] transition-colors hover:bg-stone-100"
                >
                  <mat-icon class="text-[20px] shrink-0">folder_special</mat-icon>
                  <span>Otvoriť Môj prípad</span>
                </a>
              </div>
              @if (caseState.hasConfirmedCalculation() && caseState.nextAction(); as next) {
                <a routerLink="/moj-pripad" fragment="dalsi-krok" class="mt-4 text-sm font-semibold text-[#B45309] underline">Čo mám urobiť teraz? {{ next.title }}</a>
              }
            </div>

            <!-- Right 5 Cols: Quick Situation Selector Card -->
            <div class="lg:col-span-5">
              <div class="flex h-full flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 shadow-sm">
                <div>
                  <div class="flex items-center justify-between border-b border-[#E5E0D5] pb-4">
                    <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Rýchla diagnostika situácie
                    </span>
                    <span class="font-mono-tabular text-xs text-[#B45309]">Okamžitý výpočet</span>
                  </div>
                  <h2 class="mt-4 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                    Vyberte dôvod zadržania preukazu
                  </h2>
                  <p class="mt-1 text-xs text-slate-600">
                    Kliknutím predvyplníme kalkulačku a zostavíme časovú os vášho prípadu:
                  </p>

                  <div class="mt-4 space-y-2.5">
                    <button
                      type="button"
                      (click)="quickStartScenario('alcohol', 0.35)"
                      class="flex w-full items-center justify-between rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-4 py-3 text-left transition-colors hover:border-[#0F1D36]"
                    >
                      <div>
                        <div class="text-sm font-semibold text-[#0F1D36]">Alkohol do 1,00 ‰ (pod 0,48 mg/l)</div>
                        <div class="text-xs text-slate-600">Priestupok v správnom konaní · § 22 zákona o priestupkoch</div>
                      </div>
                      <mat-icon class="text-slate-500">arrow_forward</mat-icon>
                    </button>

                    <button
                      type="button"
                      (click)="quickStartScenario('alcohol', 1.25)"
                      class="flex w-full items-center justify-between rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-4 py-3 text-left transition-colors hover:border-[#0F1D36]"
                    >
                      <div>
                        <div class="text-sm font-semibold text-[#0F1D36]">Alkohol nad 1,00 ‰ alebo odmietnutie skúšky</div>
                        <div class="text-xs text-slate-600">Trestné konanie · § 289 Trestného zákona · Nutná obhajoba</div>
                      </div>
                      <mat-icon class="text-slate-500">arrow_forward</mat-icon>
                    </button>

                    <button
                      type="button"
                      (click)="quickStartScenario('unpaid_fine', 0)"
                      class="flex w-full items-center justify-between rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-4 py-3 text-left transition-colors hover:border-[#0F1D36]"
                    >
                      <div>
                        <div class="text-sm font-semibold text-[#0F1D36]">Nezaplatená bloková pokuta na mieste (§ 71)</div>
                        <div class="text-xs text-slate-600">15-dňová lehota na úhradu a bezodkladné vrátenie VP</div>
                      </div>
                      <mat-icon class="text-slate-500">arrow_forward</mat-icon>
                    </button>

                    <button
                      type="button"
                      (click)="quickStartScenario('serious_offense', 0)"
                      class="flex w-full items-center justify-between rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-4 py-3 text-left transition-colors hover:border-[#0F1D36]"
                    >
                      <div>
                        <div class="text-sm font-semibold text-[#0F1D36]">Prekročenie rýchlosti, nehoda alebo spôsobilosť</div>
                        <div class="text-xs text-slate-600">Rozhodnutie do 15 dní · Odvolanie · Upustenie po 1/2</div>
                      </div>
                      <mat-icon class="text-slate-500">arrow_forward</mat-icon>
                    </button>
                  </div>
                </div>

                <p class="mt-4 border-t border-[#E5E0D5] pt-3 text-[11px] leading-normal text-slate-500">
                  Údaje spracúvame lokálne vo vašom prehliadači bez povinnej registrácie. Portál neposkytuje sľub vrátenia vodičského preukazu.
                </p>
              </div>
            </div>
          </div>

          <!-- Full-width 4-column Statutory Key Metrics Strip -->
          <div class="mt-8 sm:mt-10 grid grid-cols-1 gap-4 border-t border-[#E5E0D5] pt-6 sm:pt-8 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-5">
              <div class="font-mono-tabular text-xl sm:text-2xl font-semibold text-[#0F1D36]">15 dní</div>
              <div class="mt-1 text-sm font-semibold text-[#0F1D36]">Rozhodnutie o zadržaní (§ 70)</div>
              <p class="mt-1 text-xs text-slate-600">
                Zákonná lehota, v ktorej orgán PZ spravidla vydá rozhodnutie o zadržaní preukazu a maximálna doba dočasnej jazdy.
              </p>
            </div>

            <div class="rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-5">
              <div class="font-mono-tabular text-xl sm:text-2xl font-semibold text-[#0F1D36]">0,48 mg/l (1,00 ‰)</div>
              <div class="mt-1 text-sm font-semibold text-[#0F1D36]">Trestnoprávna hranica (§ 289 TZ)</div>
              <p class="mt-1 text-xs text-slate-600">
                Koncentrácia alkoholu v dychu (alebo odmietnutie testu), od ktorej sa prípad posudzuje ako prečin v trestnom konaní.
              </p>
            </div>

            <div class="rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-5">
              <div class="font-mono-tabular text-xl sm:text-2xl font-semibold text-[#0F1D36]">1/2 zákazu</div>
              <div class="mt-1 text-sm font-semibold text-[#0F1D36]">Žiadosť o upustenie od zvyšku</div>
              <p class="mt-1 text-xs text-slate-600">
                Po vykonaní polovice trestu a splnení povinností možno požiadať o podmienečné upustenie od zvyšku zákazu činnosti.
              </p>
            </div>

            <div class="rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-5">
              <div class="font-mono-tabular text-xl sm:text-2xl font-semibold text-[#0F1D36]">9 € – 99 €</div>
              <div class="mt-1 text-sm font-semibold text-[#0F1D36]">Transparentné riešenie</div>
              <p class="mt-1 text-xs text-slate-600">
                Bezplatná kalkulačka a sprievodca, administratívne vzory od 9 € s PDF exportom alebo kompletná koordinácia prípadu.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- Editorial Visual Banner Showcase (Hero & Services Identity) -->
      <section class="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div class="relative overflow-hidden rounded-2xl border border-[#E5E0D5] bg-[#0F1D36] shadow-sm">
          <img
            src="/banners/hero-services-banner.jpg"
            alt="Otvorená slovenská cesta na úsvite — symbol prehľadného návratu k vodičskému preukazu"
            width="1600"
            height="900"
            loading="eager"
            class="h-[220px] w-full object-cover sm:h-[290px] lg:h-[340px]"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-[#0F1D36]/92 via-[#0F1D36]/45 to-transparent"></div>
          <div class="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end sm:p-7 lg:p-8">
            <div class="max-w-2xl">
              <div class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
                <img
                  src="/brand/logo-mark.svg"
                  alt=""
                  width="22"
                  height="22"
                  class="h-5.5 w-5.5 rounded-full"
                />
                <span>zadrzanyvodicak.sk · Jasný postup bez stresu</span>
              </div>
              <h2 class="mt-2 font-serif-editorial text-xl font-semibold text-white sm:text-2xl lg:text-3xl">
                Od zadržania preukazu až po bezpečný návrat na cestu v jednom prehľade
              </h2>
            </div>
            <a
              routerLink="/sluzby"
              class="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#B45309] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#92400E] whitespace-nowrap shrink-0"
            >
              <span>Pozrieť Kompletný servis</span>
              <mat-icon class="text-[16px]">arrow_forward</mat-icon>
            </a>
          </div>
        </div>
      </section>

      <!-- 4-Step Editorial Process Architecture -->
      <section class="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div class="flex flex-col justify-between gap-4 border-b border-[#E5E0D5] pb-6 md:flex-row md:items-end">
          <div>
            <span class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              Cesta vodiča na jednom mieste
            </span>
            <h2 class="mt-2 font-serif-editorial text-3xl font-semibold text-[#0F1D36]">
              Ako prebieha riešenie prípadu na zadrzanyvodicak.sk
            </h2>
          </div>
          <p class="max-w-md text-sm text-slate-600">
            Každý krok nadväzuje na slovenskú legislatívu a jasne rozlišuje bezplatnú orientáciu, administratívne vzory a odbornú právnu pomoc.
          </p>
        </div>

        <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          <!-- Card 1 (Col span 2 on lg for asymmetric bento rhythm) -->
          <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-7 lg:col-span-2">
            <div>
              <div class="flex items-center gap-2 text-xs text-slate-500">
                <span class="font-mono-tabular font-semibold text-[#B45309]">01. Bezplatná diagnostika</span>
                <span aria-hidden="true">·</span>
                <span>Zákon č. 8/2009 Z. z. & Trestný zákon</span>
              </div>
              <h3 class="mt-3 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
                Kalkulačka lehôt, sankcií a povinných vyšetrení
              </h3>
              <p class="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                Zadajte nameranú hodnotu alkoholu (v mg/l alebo ‰), nezaplatenú blokovú pokutu alebo iný dôvod zadržania. Okamžite uvidíte, či ide o priestupok alebo trestný čin, kedy uplynie 15-dňová lehota na rozhodnutie, kedy môžete žiadať o skrátenie zákazu na polovicu a koľko stoja psychotesty či lekárske posudky.
              </p>
            </div>
            <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E0D5] pt-4">
              <span class="text-xs text-slate-500">Výsledok jedným kliknutím uložíte do časovej osi Môj prípad</span>
              <a
                routerLink="/kalkulacka"
                class="inline-flex items-center gap-1.5 text-sm font-semibold text-[#B45309] hover:text-[#92400E] whitespace-nowrap shrink-0"
              >
                <span>Prejsť na kalkulačku</span>
                <mat-icon class="text-[18px]">arrow_forward</mat-icon>
              </a>
            </div>
          </div>

          <!-- Card 2 -->
          <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-7">
            <div>
              <div class="flex items-center gap-2 text-xs text-slate-500">
                <span class="font-mono-tabular font-semibold text-[#B45309]">02. Dokumenty (9 – 19 €)</span>
                <span aria-hidden="true">·</span>
                <span>Export do PDF</span>
              </div>
              <h3 class="mt-3 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Generátor žiadostí a odvolaní s odbornou kontrolou
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600">
                Interaktívny formulár so živým náhľadom slovenského podania na dopravný inšpektorát alebo súd. Pri odvolaniach a trestných veciach priamo ponúka kontrolu dopravným advokátom.
              </p>
            </div>
            <div class="mt-6 border-t border-[#E5E0D5] pt-4">
              <a
                routerLink="/dokumenty"
                class="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F1D36] hover:text-[#B45309] whitespace-nowrap shrink-0"
              >
                <span>Otvoriť generátor dokumentov</span>
                <mat-icon class="text-[18px]">description</mat-icon>
              </a>
            </div>
          </div>

          <!-- Card 3 -->
          <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-7">
            <div>
              <div class="flex items-center gap-2 text-xs text-slate-500">
                <span class="font-mono-tabular font-semibold text-[#B45309]">03. Katalóg & Matching</span>
                <span aria-hidden="true">·</span>
                <span>8 krajov SR</span>
              </div>
              <h3 class="mt-3 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Advokáti, dopravní psychológovia, lekári a autoškoly
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600">
                Overení špecialisti podľa vášho kraja. Využite rýchly Advokátsky matching pre zastupovanie v konaní alebo vyhľadajte akreditovaného dopravného psychológa pre odborné poradenstvo.
              </p>
            </div>
            <div class="mt-6 border-t border-[#E5E0D5] pt-4">
              <a
                routerLink="/odbornici"
                class="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F1D36] hover:text-[#B45309] whitespace-nowrap shrink-0"
              >
                <span>Prehľadávať katalóg odborníkov</span>
                <mat-icon class="text-[18px]">person_search</mat-icon>
              </a>
            </div>
          </div>

          <!-- Card 4 (Col span 2) -->
          <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-[#0F1D36] p-7 text-white lg:col-span-2">
            <div>
              <div class="flex items-center gap-2 text-xs text-stone-300">
                <span class="font-mono-tabular font-semibold text-amber-400">04. Kompletný servis (49 – 99 €)</span>
                <span aria-hidden="true">·</span>
                <span>Osobná koordinácia prípadu</span>
              </div>
              <h3 class="mt-3 font-serif-editorial text-2xl font-semibold text-white">
                Nechcete študovať paragrafy a sledovať lehoty sami?
              </h3>
              <p class="mt-2 max-w-2xl text-sm leading-relaxed text-stone-200">
                V balíku Kompletný servis za vás pripravíme harmonogram všetkých krokov, skompletizujeme podklady k žiadosti o vrátenie vodičského preukazu, zabezpečíme termín u partnerského dopravného psychológa vo vašom kraji a sprostredkujeme kontrolu podania advokátom.
              </p>
            </div>
            <div class="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-4">
              <span class="text-xs text-stone-300">Jasný rozpis úkonov bez skrytých poplatkov</span>
              <a
                routerLink="/sluzby"
                class="inline-flex items-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#92400E] whitespace-nowrap shrink-0"
              >
                <mat-icon class="text-[18px]">verified_user</mat-icon>
                <span>Porovnať balíky 49 € a 99 €</span>
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- Proof & Public Benefit Adjacent Section ("Druhý štart za volantom") -->
      <section class="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-8 lg:p-10">
          <div class="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div class="lg:col-span-8">
              <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span class="font-semibold text-[#166534]">Verejnoprospešná iniciatíva</span>
                <span aria-hidden="true">·</span>
                <span>Bezplatná prvá pomoc a prevencia</span>
              </div>
              <h2 class="mt-2 font-serif-editorial text-2xl font-semibold text-[#0F1D36] lg:text-3xl">
                Projekt „Druhý štart za volantom“ — pomoc aj pre vodičov s nízkym príjmom
              </h2>
              <p class="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                Strata vodičského preukazu často ohrozuje dochádzanie do práce a starostlivosť o rodinu. V sekcii Druhý štart nájdete bezplatný krízový sprievodca prvých 48 hodín, kontakty na Centrum právnej pomoci a ambulancie so zníženou sadzbou pre ľudí v hmotnej tiesni, interaktívny kvíz prevencie alkoholu a databázu bezpečnej náhradnej dopravy.
              </p>
              <div class="mt-6 flex flex-wrap items-center gap-4">
                <a
                  routerLink="/druhy-start"
                  class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#0F1D36] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D]"
                >
                  <mat-icon class="text-[18px] shrink-0">volunteer_activism</mat-icon>
                  <span>Otvoriť Druhý štart za volantom (Zdarma)</span>
                </a>
                <span class="text-xs text-slate-500">
                  Hotových úloh v krízovom checkliste:
                  <strong class="font-mono-tabular text-[#0F1D36]">
                    {{ caseState.secondStartChecklistDoneIds().length }} / 5
                  </strong>
                </span>
              </div>
            </div>

            <div class="rounded-xl border border-[#E5E0D5] bg-[#FBF9F5] p-5 sm:p-6 lg:col-span-4">
              <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Právna a etická hranica portálu
              </div>
              <ul class="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700">
                <li class="flex items-start gap-2">
                  <mat-icon class="text-[16px] text-[#B45309] shrink-0">gavel</mat-icon>
                  <span>Rozlišujeme všeobecné zákonné informácie a vzory od individuálneho právneho poradenstva.</span>
                </li>
                <li class="flex items-start gap-2">
                  <mat-icon class="text-[16px] text-[#B45309] shrink-0">shield</mat-icon>
                  <span>Nikdy nesľubujeme vrátenie vodičského preukazu — rozhoduje príslušný orgán PZ alebo súd.</span>
                </li>
                <li class="flex items-start gap-2">
                  <mat-icon class="text-[16px] text-[#B45309] shrink-0">lock</mat-icon>
                  <span>Citlivé údaje o priestupkoch a konaniach sú izolované pod vaším zariadením alebo overeným účtom.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- SEO Poradňa, Zostatkový alkohol & P2 Prevention Strip -->
      <section class="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div class="flex flex-col justify-between gap-4 border-b border-[#E5E0D5] pb-5 md:flex-row md:items-end">
          <div>
            <span class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              Poradňa, prevencia a praktické riešenia
            </span>
            <h2 class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
              Najčítanejší sprievodcovia a nástroje pre vodičov
            </h2>
          </div>
          <a
            routerLink="/poradna"
            class="inline-flex items-center gap-1 text-xs font-semibold text-[#0F1D36] hover:text-[#B45309] whitespace-nowrap shrink-0"
          >
            <span>Všetci sprievodcovia v SEO poradni (8)</span>
            <mat-icon class="text-[16px]">arrow_forward</mat-icon>
          </a>
        </div>

        <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          <a
            routerLink="/alkohol-kalkulacka"
            class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-6 transition-colors hover:border-[#0F1D36]/50"
          >
            <div>
              <div class="text-xs font-semibold text-[#B45309]">Bezplatný preventívny nástroj</div>
              <h3 class="mt-1.5 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Kalkulačka odbúravania alkoholu (zostatkový alkohol)
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-600">
                Widmarkov model s hodinovým grafom poklesu na 0,00 ‰ a vyznačenou hranicou § 289 TZ (0,48 mg/l).
              </p>
            </div>
            <div class="mt-4 pt-3 border-t border-[#E5E0D5] text-xs font-semibold text-[#0F1D36]">
              Vypočítať čas vytriezvenia →
            </div>
          </a>

          <a
            routerLink="/poradna"
            class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-6 transition-colors hover:border-[#0F1D36]/50"
          >
            <div>
              <div class="text-xs font-semibold text-[#B45309]">Právna poradňa · 8 sprievodcov</div>
              <h3 class="mt-1.5 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Alkohol pod aj nad 1 ‰, § 71 pokuta, 1/2 zákazu a psychotesty
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-600">
                Detailné slovenské návody s častými otázkami (FAQ) priamo prepojené na generátor žiadostí a kalkulačku.
              </p>
            </div>
            <div class="mt-4 pt-3 border-t border-[#E5E0D5] text-xs font-semibold text-[#0F1D36]">
              Otvoriť SEO poradňu →
            </div>
          </a>

          <a
            routerLink="/riesenia"
            class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-6 transition-colors hover:border-[#0F1D36]/50"
          >
            <div>
              <div class="text-xs font-semibold text-[#B45309]">P2 moduly · Prevencia & mobilita</div>
              <h3 class="mt-1.5 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Certifikované alkohol testery, kondičné jazdy a náhradná doprava
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-600">
                Porovnanie elektrochemických testerov (EN 16280), autoškôl na preskúšanie a legálnej dopravy počas zákazu.
              </p>
            </div>
            <div class="mt-4 pt-3 border-t border-[#E5E0D5] text-xs font-semibold text-[#0F1D36]">
              Prejsť na P2 riešenia →
            </div>
          </a>
        </div>
      </section>
    </div>
  `,
})
export class HomePage {
  readonly caseState = inject(CaseState);
  private readonly router = inject(Router);

  quickStartScenario(reason: RetentionReason, alcoholPermille: number): void {
    const current = this.caseState.activeInput();
    this.caseState.calculationDraft.set({
      ...current,
      reason,
      alcoholValue: alcoholPermille,
      alcoholUnit: 'permille',
    });
    this.router.navigate(['/kalkulacka']);
  }
}
