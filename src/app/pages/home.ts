import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import { RETENTION_CATEGORIES, RETENTION_REASON_GROUPS, RetentionReason } from '../core/legal-data';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="space-y-12 sm:space-y-16 pb-12 sm:pb-16">
      <!-- Hero Section (100dvh viewport-fitted on desktop, tablet & mobile) -->
      <section class="screen-dvh border-b border-[#E5E0D5] bg-[#FBF9F5] py-4 sm:py-6">
        <div class="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
          <!-- Nezávislé vyhlásenie (unboxed metadata with · separators) -->
          <div class="mb-2 sm:mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <span class="font-semibold text-[#0F1D36]">Nezávislá slovenská informačná platforma</span>
            <span aria-hidden="true">·</span>
            <span>Zákon č. 8/2009 Z. z. o cestnej premávke</span>
            <span aria-hidden="true">·</span>
            <span>Údaje k 5. 12. 2026</span>
          </div>

          <h1 class="font-serif-editorial text-[1.375rem] font-semibold leading-[1.18] tracking-tight text-[#0F1D36] sm:text-[1.75rem] lg:text-[2rem]">
            Zadržali vám vodičský preukaz? Zorientujte sa v možných krokoch od prvého dňa až po vrátenie preukazu.
          </h1>
          <p class="mt-2 text-sm leading-relaxed text-slate-700 sm:text-[15px]">
            Zorientujte sa v možných postupoch podľa § 70, § 71 a § 289 Trestného zákona, v príkladoch nákladov a vzoroch podaní. Lehoty, prípadné upustenie od zákazu a povinnosti overte podľa rozhodnutia a s odborníkom.
          </p>

          <!-- Výber dôvodu: hlavná akcia stránky, osem kategórií v dvoch skupinách -->
          <div class="mt-4 rounded-2xl border-2 border-[#0F1D36] bg-white p-3 shadow-md sm:p-5">
            <div class="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Rýchla diagnostika situácie
            </div>
            <h2 class="mt-0.5 font-serif-editorial text-xl font-bold leading-tight text-[#0F1D36] sm:text-2xl lg:text-[1.75rem]">
              Vyberte dôvod zadržania preukazu
            </h2>
            <p class="mt-1 text-[13px] text-slate-700">
              Kliknutím predvyplníme dôvod. Nameranú hodnotu a dátum zadáte sami:
            </p>

            <div class="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
              @for (group of groups; track group.id) {
                <div class="flex flex-col overflow-hidden rounded-xl border border-[#0F1D36] bg-[#FBF9F5]">
                  <h3 class="bg-[#0F1D36] px-3 py-1.5 text-sm font-semibold text-white sm:px-4">{{ group.label }}</h3>
                  <div class="flex grow flex-col gap-2 p-2 sm:p-2.5">
                    @for (category of group.categories; track category.id) {
                      @if (category.choices.length === 1) {
                        <button
                          type="button"
                          [attr.data-category]="category.id"
                          (click)="quickStartScenario(category.choices[0].reason)"
                          class="group flex w-full grow items-center gap-3 rounded-lg border border-[#0F1D36]/60 bg-white px-3 py-2 text-left shadow-sm transition-shadow motion-reduce:transition-none hover:border-[#B45309] hover:ring-2 hover:ring-[#B45309] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#B45309]"
                        >
                          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0F1D36] text-white group-hover:bg-[#B45309]">
                            <mat-icon>{{ category.icon }}</mat-icon>
                          </span>
                          <span class="min-w-0 grow">
                            <span class="block text-base font-bold leading-snug text-[#0F1D36]">{{ category.title }}</span>
                            <span class="block text-[13px] leading-snug text-slate-700">{{ category.note }}</span>
                          </span>
                          <mat-icon class="shrink-0 text-[#B45309]">arrow_forward</mat-icon>
                        </button>
                      } @else {
                        <div
                          role="group"
                          [attr.data-category]="category.id"
                          [attr.aria-label]="category.title"
                          class="rounded-lg border border-[#0F1D36]/60 bg-white px-3 py-2 shadow-sm"
                        >
                          <div class="flex items-center gap-3">
                            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0F1D36] text-white">
                              <mat-icon>{{ category.icon }}</mat-icon>
                            </span>
                            <div class="min-w-0">
                              <div class="text-base font-bold leading-snug text-[#0F1D36]">{{ category.title }}</div>
                              <div class="text-[13px] leading-snug text-slate-700">{{ category.note }}</div>
                            </div>
                          </div>
                          <div class="mt-2 grid grid-cols-2 gap-2">
                            @for (choice of category.choices; track choice.reason) {
                              <button
                                type="button"
                                (click)="quickStartScenario(choice.reason)"
                                class="min-h-11 rounded-md border border-[#0F1D36] bg-[#FBF9F5] px-2 py-1.5 text-center text-sm font-bold leading-tight text-[#0F1D36] transition-shadow motion-reduce:transition-none hover:border-[#B45309] hover:ring-2 hover:ring-[#B45309] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#B45309]"
                              >
                                {{ choice.label }}
                              </button>
                            }
                          </div>
                        </div>
                      }
                    }
                  </div>
                </div>
              }
            </div>

            <p class="mt-3 text-[13px] leading-normal text-slate-600">
              Bez registrácie sa údaje ukladajú vo vašom prehliadači. Ak sa prihlásite cez Google, prípad sa zálohuje vo vašom účte (pozri Ochranu údajov). Portál neposkytuje sľub vrátenia vodičského preukazu.
            </p>
          </div>

          <div class="mt-5 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <a
              routerLink="/kalkulacka"
              class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#B45309] px-5 sm:px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#92400E]"
            >
              <mat-icon class="text-[20px] shrink-0">calculate</mat-icon>
              <span>Spustiť bezplatnú kalkulačku</span>
            </a>
            <a
              routerLink="/moj-pripad"
              class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-[#0F1D36] bg-white px-5 py-3.5 text-sm font-semibold text-[#0F1D36] transition-colors hover:bg-stone-100"
            >
              <mat-icon class="text-[20px] shrink-0">folder_special</mat-icon>
              <span>Otvoriť Môj prípad</span>
            </a>
          @if (caseState.hasConfirmedCalculation() && caseState.nextAction(); as next) {
            <a routerLink="/moj-pripad" fragment="dalsi-krok" class="inline-flex min-h-11 items-center text-sm font-semibold text-[#B45309] underline">Čo mám urobiť teraz? {{ next.title }}</a>
          }
          </div>

          <!-- Doplnkové údaje: zámerne tichšie než výber dôvodu, riadky kariet sú zarovnané cez subgrid -->
          <div class="mt-6 grid grid-cols-1 gap-3 border-t border-[#E5E0D5] pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <div class="rounded-lg border border-[#E5E0D5] p-4 sm:row-span-3 sm:grid sm:grid-rows-subgrid sm:gap-y-1">
              <div class="font-mono-tabular text-lg font-semibold whitespace-nowrap text-slate-700">15 dní</div>
              <div class="mt-1 text-sm font-semibold text-[#0F1D36] sm:mt-0">Rozhodnutie o zadržaní (§ 70)</div>
              <p class="mt-1 text-[13px] leading-relaxed text-slate-600 sm:mt-0">
                Pri niektorých dôvodoch zadržania zákon ustanovuje lehotu na vydanie rozhodnutia; existujú výnimky. Povolenie jazdy platí len v rozsahu uvedenom v potvrdení.
              </p>
            </div>
            <div class="rounded-lg border border-[#E5E0D5] p-4 sm:row-span-3 sm:grid sm:grid-rows-subgrid sm:gap-y-1">
              <div class="font-mono-tabular text-lg font-semibold whitespace-nowrap text-slate-700">0,48 mg/l <span class="block text-sm font-medium">(1,00 ‰)</span></div>
              <div class="mt-1 text-sm font-semibold text-[#0F1D36] sm:mt-0">Orientačná hodnota z praxe, nie zákonná hranica (§ 289 TZ)</div>
              <p class="mt-1 text-[13px] leading-relaxed text-slate-600 sm:mt-0">
                Hodnota nie je automatickou zákonnou hranicou. Stav vodiča a okolnosti prípadného odmietnutia sa posudzujú individuálne.
              </p>
            </div>
            <div class="rounded-lg border border-[#E5E0D5] p-4 sm:row-span-3 sm:grid sm:grid-rows-subgrid sm:gap-y-1">
              <div class="font-mono-tabular text-lg font-semibold whitespace-nowrap text-slate-700">1/2 zákazu</div>
              <div class="mt-1 text-sm font-semibold text-[#0F1D36] sm:mt-0">Žiadosť o upustenie od zvyšku</div>
              <p class="mt-1 text-[13px] leading-relaxed text-slate-600 sm:mt-0">
                V niektorých prípadoch možno po vykonaní polovice zákazu požiadať o upustenie od jeho zvyšku. Platia zákonné podmienky a výnimky.
              </p>
            </div>
            <div class="rounded-lg border border-[#E5E0D5] p-4 sm:row-span-3 sm:grid sm:grid-rows-subgrid sm:gap-y-1">
              <div class="font-mono-tabular text-lg font-semibold whitespace-nowrap text-slate-700">9 € – 99 €</div>
              <div class="mt-1 text-sm font-semibold text-[#0F1D36] sm:mt-0">Ceny našich služieb</div>
              <p class="mt-1 text-[13px] leading-relaxed text-slate-600 sm:mt-0">
                Kalkulačka a vyhľadávanie odborníkov sú zadarmo. Všeobecné vzory stoja <span class="whitespace-nowrap">9 – 19 €</span>, organizačná asistencia 49&nbsp;€ alebo 99&nbsp;€. Služby advokáta v cene nie sú.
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
            srcset="/banners/hero-services-banner-640.webp 640w, /banners/hero-services-banner-960.webp 960w, /banners/hero-services-banner-1600.webp 1600w"
            sizes="(min-width: 1200px) 1152px, 100vw"
            alt="Otvorená slovenská cesta na úsvite — symbol prehľadného návratu k vodičskému preukazu"
            width="1600"
            height="900"
            loading="lazy"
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
              <span>Pozrieť balíky asistencie</span>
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
                Zadajte údaje o svojom prípade a získajte orientačný prehľad možných krokov a nákladov. Právnu kvalifikáciu, lehoty a povinnosti si overte podľa rozhodnutia a s odborníkom.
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
                Všeobecné vzory žiadostí a odvolaní
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600">
                Vyplníte údaje, skontrolujete náhľad a uložíte si PDF. Ak chcete podanie skontrolovať advokátom, dohodnete sa a zaplatíte priamo jemu.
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
                <span class="font-mono-tabular font-semibold text-[#B45309]">03. Odborníci (zadarmo)</span>
                <span aria-hidden="true">·</span>
                <span>8 krajov SR</span>
              </div>
              <h3 class="mt-3 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Advokáti, dopravní psychológovia, lekári a autoškoly
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600">
                Vyhľadávanie aj odoslanie dopytu je bezplatné. Na službe a cene sa dohodnete priamo s odborníkom.
              </p>
            </div>
            <div class="mt-6 border-t border-[#E5E0D5] pt-4">
              <a
                routerLink="/odbornici"
                class="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F1D36] hover:text-[#B45309] whitespace-nowrap shrink-0"
              >
                <span>Prejsť na odborníkov</span>
                <mat-icon class="text-[18px]">person_search</mat-icon>
              </a>
            </div>
          </div>

          <!-- Card 4 (Col span 2) -->
          <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-[#0F1D36] p-7 text-white lg:col-span-2">
            <div>
              <div class="flex items-center gap-2 text-xs text-stone-300">
                <span class="font-mono-tabular font-semibold text-amber-400">04. Asistencia (49 € a 99 €)</span>
                <span aria-hidden="true">·</span>
                <span>Bez právnych služieb</span>
              </div>
              <h3 class="mt-3 font-serif-editorial text-2xl font-semibold text-white">
                Nechcete zostať na papierovanie sami?
              </h3>
              <p class="mt-2 max-w-2xl text-sm leading-relaxed text-stone-200">
                Pripravíme prehľad krokov, doplníme všeobecné vzory o vaše údaje a pomôžeme usporiadať podklady. Právne služby a vyšetrenia si dohodnete a zaplatíte priamo u odborníkov.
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
                Strata vodičského preukazu často ohrozuje dochádzanie do práce a starostlivosť o rodinu. V sekcii Druhý štart nájdete bezplatný krízový sprievodca prvých 48 hodín, kontakt na Centrum právnej pomoci, interaktívny kvíz prevencie alkoholu a databázu bezpečnej náhradnej dopravy.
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
                  <span>EB-EU s. r. o. nie je advokátska kancelária. Právne služby poskytuje a účtuje priamo nezávislý advokát.</span>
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

      <!-- Poradňa, zostatkový alkohol a prevencia -->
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
            <span>Všetci sprievodcovia v poradni (8)</span>
            <mat-icon class="text-[16px]">arrow_forward</mat-icon>
          </a>
        </div>

        <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          <a
            routerLink="/alkohol-kalkulacka"
            class="flex flex-col justify-between rounded-xl border border-[#0F1D36]/60 bg-white p-6 transition-colors hover:border-[#0F1D36]"
          >
            <div>
              <div class="text-xs font-semibold text-[#B45309]">Bezplatný preventívny nástroj</div>
              <h3 class="mt-1.5 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Kalkulačka odbúravania alkoholu (zostatkový alkohol)
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-600">
                Orientačný Widmarkov model s grafom poklesu alkoholu. Model neurčuje bezpečný čas na vedenie vozidla ani právnu kvalifikáciu.
              </p>
            </div>
            <div class="mt-4 pt-3 border-t border-[#E5E0D5] text-xs font-semibold text-[#0F1D36]">
              Vypočítať čas vytriezvenia →
            </div>
          </a>

          <a
            routerLink="/poradna"
            class="flex flex-col justify-between rounded-xl border border-[#0F1D36]/60 bg-white p-6 transition-colors hover:border-[#0F1D36]"
          >
            <div>
              <div class="text-xs font-semibold text-[#B45309]">Informačná poradňa · 8 sprievodcov</div>
              <h3 class="mt-1.5 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Alkohol pod aj nad 1 ‰, § 71 pokuta, 1/2 zákazu a psychotesty
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-600">
                Detailné slovenské návody s častými otázkami (FAQ) priamo prepojené na generátor žiadostí a kalkulačku.
              </p>
            </div>
            <div class="mt-4 pt-3 border-t border-[#E5E0D5] text-xs font-semibold text-[#0F1D36]">
              Otvoriť poradňu →
            </div>
          </a>

          <a
            routerLink="/riesenia"
            class="flex flex-col justify-between rounded-xl border border-[#0F1D36]/60 bg-white p-6 transition-colors hover:border-[#0F1D36]"
          >
            <div>
              <div class="text-xs font-semibold text-[#B45309]">Prevencia a mobilita</div>
              <h3 class="mt-1.5 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Alkohol testery, kondičné jazdy a náhradná doprava
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-600">
                Na čo sa pozerať pri výbere alkohol testera, preskúšanie v autoškole a legálna doprava počas zákazu.
              </p>
            </div>
            <div class="mt-4 pt-3 border-t border-[#E5E0D5] text-xs font-semibold text-[#0F1D36]">
              Pozrieť riešenia →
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
  readonly groups = RETENTION_REASON_GROUPS.map(({ id, label }) => ({
    id,
    label,
    categories: RETENTION_CATEGORIES.filter((category) => category.group === id),
  }));

  quickStartScenario(reason: RetentionReason): void {
    this.caseState.preselectedReason.set(reason);
    this.router.navigate(['/kalkulacka']);
  }
}
