import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import { SPECIALISTS_CATALOG } from '../core/legal-data';
import {
  ALTERNATIVE_TRANSPORT_OPTIONS,
  AlternativeTransportItem,
  BREATHALYZER_CATALOG,
} from '../core/seo-content';
import { SeoMeta } from '../core/seo-meta';

type SolutionTab = 'testery' | 'autoskoly' | 'doprava';

@Component({
  selector: 'app-solutions',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
      <!-- Page Header -->
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span class="font-semibold text-[#B45309]">Praktické riešenia pre vodičov</span>
          <span aria-hidden="true">·</span>
          <span>Prevencia, kondičné jazdy a bezpečná náhradná mobilita</span>
          <span aria-hidden="true">·</span>
          <span>Orientačné porovnanie</span>
        </div>
        <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
          Alkohol testery, kondičné jazdy a legálna náhradná doprava
        </h1>
        <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Praktické nástroje na obdobie bez vodičského preukazu aj pre bezpečný návrat za volant. Každý krok alebo odporúčanie si môžete jedným kliknutím uložiť do pripomienok vo vašom module Môj prípad.
        </p>
      </div>

      <!-- Segmented Module Tabs -->
      <div class="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-4 rounded-xl border border-[#E5E0D5] bg-white p-3 shadow-xs">
        <div class="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-1 rounded-lg bg-[#FBF9F5] p-1">
          <button
            type="button"
            (click)="activeTab.set('testery')"
            [class]="
              activeTab() === 'testery'
                ? 'rounded-md bg-[#0F1D36] px-4 py-2 text-xs font-semibold text-white text-left sm:text-center'
                : 'rounded-md px-4 py-2 text-xs font-medium text-slate-600 hover:text-[#0F1D36] text-left sm:text-center'
            "
          >
            01. Alkohol testery (prevencia)
          </button>
          <button
            type="button"
            (click)="activeTab.set('autoskoly')"
            [class]="
              activeTab() === 'autoskoly'
                ? 'rounded-md bg-[#0F1D36] px-4 py-2 text-xs font-semibold text-white text-left sm:text-center'
                : 'rounded-md px-4 py-2 text-xs font-medium text-slate-600 hover:text-[#0F1D36] text-left sm:text-center'
            "
          >
            02. Autoškoly a kondičné jazdy
          </button>
          <button
            type="button"
            (click)="activeTab.set('doprava')"
            [class]="
              activeTab() === 'doprava'
                ? 'rounded-md bg-[#0F1D36] px-4 py-2 text-xs font-semibold text-white text-left sm:text-center'
                : 'rounded-md px-4 py-2 text-xs font-medium text-slate-600 hover:text-[#0F1D36] text-left sm:text-center'
            "
          >
            03. Bezpečná náhradná doprava
          </button>
        </div>

        <a
          routerLink="/alkohol-kalkulacka"
          class="inline-flex items-center gap-1.5 px-2 text-xs font-semibold text-[#B45309] hover:text-[#92400E] whitespace-nowrap shrink-0"
        >
          <mat-icon class="text-[16px]">schedule</mat-icon>
          <span>Kalkulačka zostatkového alkoholu →</span>
        </a>
      </div>

      <!-- TAB 1: Certified Breathalyzers -->
      @if (activeTab() === 'testery') {
        <section class="mt-8 space-y-6">
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6">
            <h2 class="font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
              Prečo pri prevencii vyberať výlučne elektrochemický (Fuel-Cell) senzor
            </h2>
            <p class="mt-2 max-w-3xl text-xs leading-relaxed text-slate-600">
              Lacné polovodičové testery z čerpacích staníc reagujú aj na kávu, ústnu vodu či cigaretový dym a strácajú presnosť po niekoľkých týždňoch. Pri slovenskej nulovej tolerancii (0,00 ‰) má zmysel len kalibrovaný elektrochemický senzor s certifikáciou EN 16280.
            </p>
          </div>

          <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
            @for (item of breathalyzers; track item.id) {
              <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs">
                <div>
                  <div class="flex items-center justify-between text-xs text-slate-500">
                    <span class="font-semibold text-[#B45309]">{{ item.tierLabel }}</span>
                    <span class="font-mono-tabular font-semibold text-[#0F1D36]">{{ item.priceRangeEur }}</span>
                  </div>

                  <h3 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36] leading-snug">
                    {{ item.name }}
                  </h3>

                  <dl class="mt-4 space-y-2 border-y border-[#E5E0D5] py-3 text-xs">
                    <div class="flex justify-between gap-2">
                      <dt class="text-slate-500">Senzor:</dt>
                      <dd class="text-right font-medium text-[#0F1D36]">{{ item.sensorType }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-slate-500">Presnosť:</dt>
                      <dd class="text-right font-mono-tabular font-medium text-[#0F1D36]">{{ item.accuracy }}</dd>
                    </div>
                    <div class="flex justify-between gap-2">
                      <dt class="text-slate-500">Kalibrácia:</dt>
                      <dd class="text-right font-medium text-[#0F1D36]">{{ item.calibrationInterval }}</dd>
                    </div>
                  </dl>

                  <p class="mt-3 text-xs text-slate-700">
                    <strong>Vhodné pre:</strong> {{ item.bestFor }}
                  </p>

                  <ul class="mt-3 space-y-1.5 text-xs text-slate-600">
                    @for (hl of item.highlights; track hl) {
                      <li class="flex items-start gap-2">
                        <span aria-hidden="true" class="text-[#B45309]">—</span>
                        <span>{{ hl }}</span>
                      </li>
                    }
                  </ul>
                </div>

                <div class="mt-6 border-t border-[#E5E0D5] pt-4 space-y-2.5">
                  <button
                    type="button"
                    (click)="saveTaskReminder('Zaobstarať / kalibrovať: ' + item.name, 'Orientačná cena ' + item.priceRangeEur + ' · ' + item.calibrationInterval)"
                    class="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0F1D36] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D]"
                  >
                    <mat-icon class="text-[16px]">bookmark_add</mat-icon>
                    <span>Uložiť do pripomienok v Môj prípad</span>
                  </button>
                  <div class="text-[11px] text-slate-500">{{ item.partnerDisclosure }}</div>
                </div>
              </div>
            }
          </div>
        </section>
      }

      <!-- TAB 2: Driving Schools & Refresher Courses -->
      @if (activeTab() === 'autoskoly') {
        <section class="mt-8 space-y-6">
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6">
            <h2 class="font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
              Preskúšanie odbornej spôsobilosti, doškoľovacie kurzy a kondičné jazdy
            </h2>
            <p class="mt-2 max-w-3xl text-xs leading-relaxed text-slate-600">
              Pri zákaze činnosti od 2 rokov alebo pri pravidle 3 závažných priestupkov za 12 mesiacov (§ 91 zákona č. 8/2009 Z. z.) nariaďuje dopravný inšpektorát preskúšanie z pravidiel cestnej premávky (nové elektronické testy MV SR) a praktickú jazdu. Po dlhšej prestávke odporúčame aj 2–4 kondičné jazdy pre bezpečný návrat.
            </p>
          </div>

          @if (drivingSchools.length === 0) {
            <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 text-sm text-slate-600">
              Zoznam autoškôl pripravujeme. Zverejníme iba autoškoly, ktoré so zápisom súhlasili.
              <a routerLink="/odbornici" [queryParams]="{ kategoria: 'autoskola' }" class="font-semibold text-[#B45309] hover:text-[#92400E]">Poslať bezplatný dopyt →</a>
            </div>
          }

          <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
            @for (school of drivingSchools; track school.id) {
              <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs">
                <div>
                  <div class="flex items-center justify-between text-xs text-slate-500">
                    <span class="font-semibold text-[#B45309]">{{ school.city }} ({{ school.region }})</span>
                    <span class="font-mono-tabular">{{ school.verifiedBarOrChamberId }}</span>
                  </div>
                  <h3 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                    {{ school.name }}
                  </h3>
                  <p class="mt-1 text-xs font-medium text-slate-700">{{ school.specialization }}</p>

                  <ul class="mt-3 space-y-1.5 text-xs text-slate-600">
                    @for (hl of school.highlights; track hl) {
                      <li class="flex items-start gap-2">
                        <span aria-hidden="true" class="text-[#B45309]">—</span>
                        <span>{{ hl }}</span>
                      </li>
                    }
                  </ul>
                </div>

                <div class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E0D5] pt-4">
                  <div class="text-xs font-semibold text-[#0F1D36]">{{ school.priceIndication }}</div>
                  <div class="flex items-center gap-2">
                    <a
                      routerLink="/odbornici"
                      [queryParams]="{ kategoria: 'autoskola' }"
                      class="inline-flex items-center gap-1.5 rounded-lg bg-[#B45309] px-4 py-2 text-xs font-semibold text-white hover:bg-[#92400E] whitespace-nowrap shrink-0"
                    >
                      <span>Kontaktovať cez katalóg</span>
                      <mat-icon class="text-[16px]">arrow_forward</mat-icon>
                    </a>
                  </div>
                </div>
              </div>
            }
          </div>
        </section>
      }

      <!-- TAB 3: Alternative Safe Transport -->
      @if (activeTab() === 'doprava') {
        <section class="mt-8 space-y-6">
          <div class="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E0D5] bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Legálne možnosti dopravy počas zadržania vodičského preukazu
              </h2>
              <p class="mt-1 text-xs text-slate-600">
                Filtrujte podľa toho, či riešite akútny odvoz auta po kontrole alebo každodenné dochádzanie do práce.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-1 rounded-lg bg-[#FBF9F5] p-1">
              <button
                type="button"
                (click)="transportFilter.set('all')"
                [class]="
                  transportFilter() === 'all'
                    ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white'
                    : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36]'
                "
              >
                Všetko
              </button>
              <button
                type="button"
                (click)="transportFilter.set('akutny_odvoz')"
                [class]="
                  transportFilter() === 'akutny_odvoz'
                    ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white'
                    : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36]'
                "
              >
                Akútny odvoz
              </button>
              <button
                type="button"
                (click)="transportFilter.set('kazdodenne_dochadzanie')"
                [class]="
                  transportFilter() === 'kazdodenne_dochadzanie'
                    ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white'
                    : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36]'
                "
              >
                Dochádzanie
              </button>
              <button
                type="button"
                (click)="transportFilter.set('zdielana_mobilita')"
                [class]="
                  transportFilter() === 'zdielana_mobilita'
                    ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white'
                    : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36]'
                "
              >
                E-bicykel & spolujazda
              </button>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
            @for (opt of filteredTransport(); track opt.id) {
              <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs">
                <div>
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span class="font-semibold text-[#B45309]">{{ opt.modeLabel }}</span>
                    <span>{{ opt.coverage }}</span>
                  </div>
                  <h3 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                    {{ opt.name }}
                  </h3>
                  <p class="mt-2 text-xs leading-relaxed text-slate-600">
                    {{ opt.description }}
                  </p>
                  <div class="mt-3 rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3 text-xs text-slate-700">
                    <strong class="text-[#0F1D36]">Právna poznámka:</strong> {{ opt.legalTip }}
                  </div>
                </div>

                <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E0D5] pt-4">
                  <span class="font-mono-tabular text-xs font-semibold text-[#0F1D36]">
                    {{ opt.priceIndication }}
                  </span>
                  <button
                    type="button"
                    (click)="saveTaskReminder('Náhradná doprava: ' + opt.name, opt.priceIndication + ' · ' + opt.coverage)"
                    class="inline-flex items-center gap-1.5 rounded-lg border border-[#0F1D36] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1D36] hover:bg-stone-100 whitespace-nowrap shrink-0"
                  >
                    <mat-icon class="text-[16px]">bookmark_add</mat-icon>
                    <span>Pridať do môjho plánu</span>
                  </button>
                </div>
              </div>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class SolutionsPage {
  private readonly caseState = inject(CaseState);
  private readonly seoMeta = inject(SeoMeta);

  readonly activeTab = signal<SolutionTab>('testery');
  readonly transportFilter = signal<'all' | AlternativeTransportItem['mode']>('all');

  readonly breathalyzers = BREATHALYZER_CATALOG;
  readonly drivingSchools = SPECIALISTS_CATALOG.filter((s) => s.category === 'autoskola');

  readonly filteredTransport = computed(() => {
    const mode = this.transportFilter();
    if (mode === 'all') {
      return ALTERNATIVE_TRANSPORT_OPTIONS;
    }
    return ALTERNATIVE_TRANSPORT_OPTIONS.filter((item) => item.mode === mode);
  });

  constructor() {
    this.seoMeta.updatePageMeta({
      title: 'Alkohol testery, kondičné jazdy a náhradná doprava — zadrzanyvodicak.sk',
      description:
        'Porovnanie elektrochemických alkohol testerov (EN 16280 podľa údajov výrobcu), možností preskúšania v autoškole a legálnej náhradnej dopravy počas zadržania vodičského preukazu.',
    });
  }

  saveTaskReminder(title: string, note: string): void {
    const today = new Date().toISOString().slice(0, 10);
    this.caseState.addReminder(title, today, note);
  }
}
