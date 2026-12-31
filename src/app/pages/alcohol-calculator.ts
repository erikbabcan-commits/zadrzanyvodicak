import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { SeoMeta } from '../core/seo-meta';

interface DrinkPreset {
  id: string;
  label: string;
  volumeMl: number;
  abvPercent: number;
  gramsAlcohol: number;
}

interface CurvePoint {
  hourOffset: number;
  clockLabel: string;
  permille: number;
  mgl: number;
  x: number;
  y: number;
}

const DRINK_PRESETS: DrinkPreset[] = [
  { id: 'beer10', label: 'Pivo 10° (0,5 l · 4,1 %)', volumeMl: 500, abvPercent: 4.1, gramsAlcohol: 16.2 },
  { id: 'beer12', label: 'Pivo 12° (0,5 l · 5,0 %)', volumeMl: 500, abvPercent: 5.0, gramsAlcohol: 19.7 },
  { id: 'wine', label: 'Víno biele/červené (0,2 l · 12 %)', volumeMl: 200, abvPercent: 12.0, gramsAlcohol: 18.9 },
  { id: 'spirit40', label: 'Destilát 40 % (0,04 l)', volumeMl: 40, abvPercent: 40.0, gramsAlcohol: 12.6 },
  { id: 'spirit52', label: 'Domáci destilát 52 % (0,05 l)', volumeMl: 50, abvPercent: 52.0, gramsAlcohol: 20.5 },
  { id: 'radler', label: 'Cider / Radler (0,33 l · 4,5 %)', volumeMl: 330, abvPercent: 4.5, gramsAlcohol: 11.7 },
];

@Component({
  selector: 'app-alcohol-calculator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
      <!-- Page Header + Calculator Switcher -->
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
              <span class="font-semibold text-[#B45309]">Bezplatný preventívny nástroj</span>
              <span aria-hidden="true">·</span>
              <span>Konzervatívny Widmarkov model</span>
              <span aria-hidden="true">·</span>
              <span>Nulová tolerancia v SR (0,00 ‰)</span>
            </div>
            <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
              Kalkulačka odbúravania alkoholu (zostatkový alkohol)
            </h1>
            <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              Pozrite si modelový odhad hladiny alkoholu a jeho poklesu. Skutočný priebeh sa môže výrazne líšiť a model nevie určiť, kedy môžete bezpečne šoférovať.
            </p>
          </div>

          <!-- Functional Segmented Switcher between the 2 Calculators -->
          <div class="inline-flex max-w-full overflow-x-auto items-center gap-1 rounded-lg border border-[#E5E0D5] bg-white p-1 self-start shrink-0">
            <a
              routerLink="/kalkulacka"
              class="inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#0F1D36] whitespace-nowrap shrink-0"
            >
              Kalkulačka vrátenia VP
            </a>
            <span
              class="inline-flex min-h-11 items-center rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              Zostatkový alkohol
            </span>
          </div>
        </div>
      </div>

      <!-- Mandatory Safety Warning Banner -->
      <div class="mt-6 rounded-xl border border-[#991B1B]/30 bg-white p-4 shadow-xs">
        <div class="flex items-start gap-3">
          <mat-icon class="mt-0.5 text-[#991B1B] shrink-0">warning</mat-icon>
          <p class="text-xs leading-relaxed text-slate-700">
            <strong class="text-[#991B1B]">Dôležité bezpečnostné upozornenie:</strong> Výpočet je iba orientačný a neurčuje bezpečný čas na jazdu. Ani kalibrovaný tester nezaručuje nulovú hladinu. Ak máte pochybnosti, neveďte vozidlo a zvoľte iný spôsob dopravy.
          </p>
        </div>
      </div>

      <!-- Main Split Workspace -->
      <div class="mt-6 sm:mt-8 grid grid-cols-1 items-start gap-6 sm:gap-8 lg:grid-cols-12">
        <!-- Left 5 Cols: Profile & Drinks Builder -->
        <div class="rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-6 shadow-sm lg:col-span-5 space-y-6">
          <div class="flex items-center justify-between border-b border-[#E5E0D5] pb-4">
            <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">
              Parametre konzumácie
            </h2>
            <button
              type="button"
              (click)="resetAll()"
              class="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0F1D36]"
            >
              <mat-icon class="text-[16px]">restart_alt</mat-icon>
              <span>Vynulovať</span>
            </button>
          </div>

          <!-- Gender & Weight -->
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                1. Pohlavie
              </span>
              <div class="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-[#FBF9F5] p-1 border border-[#E5E0D5]">
                <button
                  type="button"
                  (click)="gender.set('male')"
                  [class]="
                    gender() === 'male'
                      ? 'rounded-md bg-[#0F1D36] py-1.5 text-xs font-semibold text-white'
                      : 'rounded-md py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36]'
                  "
                >
                  Muž
                </button>
                <button
                  type="button"
                  (click)="gender.set('female')"
                  [class]="
                    gender() === 'female'
                      ? 'rounded-md bg-[#0F1D36] py-1.5 text-xs font-semibold text-white'
                      : 'rounded-md py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36]'
                  "
                >
                  Žena
                </button>
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between">
                <label for="weight-input" class="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  2. Hmotnosť
                </label>
                <span class="font-mono-tabular text-xs font-semibold text-[#0F1D36]">
                  {{ weightKg() }} kg
                </span>
              </div>
              <input
                id="weight-input"
                type="range"
                min="45"
                max="140"
                step="1"
                [value]="weightKg()"
                (input)="onWeightInput($event)"
                class="mt-3 w-full accent-[#B45309]"
              />
            </div>
          </div>

          <!-- Start Time & Duration -->
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label for="start-time" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                3. Začiatok pitia
              </label>
              <input
                id="start-time"
                type="time"
                [value]="startTime()"
                (change)="onStartTimeChange($event)"
                class="mt-1.5 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              />
            </div>

            <div>
              <label for="drinking-hours" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                4. Trvanie konzumácie
              </label>
              <select
                id="drinking-hours"
                [value]="drinkingDurationHours()"
                (change)="onDurationChange($event)"
                class="mt-1.5 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              >
                <option value="1">1 hodina</option>
                <option value="2">2 hodiny</option>
                <option value="3">3 hodiny</option>
                <option value="4">4 hodiny</option>
                <option value="5">5 hodín</option>
                <option value="6">6 hodín</option>
              </select>
            </div>
          </div>

          <!-- Stomach & Safety Margin Checkboxes -->
          <div class="space-y-2 border-t border-[#E5E0D5] pt-4 text-xs text-slate-700">
            <label class="flex cursor-pointer items-center gap-2.5">
              <input
                id="full-stomach"
                type="checkbox"
                [checked]="fullStomach()"
                (change)="fullStomach.set(!fullStomach())"
                class="rounded accent-[#0F1D36]"
              />
              <span>Plný žalúdok (výdatné jedlo pred alebo počas konzumácie)</span>
            </label>
            <label class="flex cursor-pointer items-center gap-2.5">
              <input
                id="slow-metabolism-safety"
                type="checkbox"
                [checked]="slowMetabolismSafety()"
                (change)="slowMetabolismSafety.set(!slowMetabolismSafety())"
                class="rounded accent-[#B45309]"
              />
              <span>Bezpečnostná rezerva — pomalšie odbúravanie / únava (−20 %)</span>
            </label>
          </div>

          <!-- Drinks Counter List -->
          <div class="border-t border-[#E5E0D5] pt-4">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-600">
                5. Skonzumované nápoje
              </span>
              <span class="font-mono-tabular text-xs text-slate-500">
                Čistý etanol: {{ totalGramsAlcohol().toFixed(1) }} g
              </span>
            </div>

            <div class="mt-3 divide-y divide-[#E5E0D5]">
              @for (preset of presets; track preset.id) {
                @let qty = drinkCounts()[preset.id] || 0;
                <div class="flex items-center justify-between gap-2 py-2.5">
                  <div class="text-xs">
                    <div class="font-semibold text-[#0F1D36]">{{ preset.label }}</div>
                    <div class="font-mono-tabular text-[11px] text-slate-500">
                      {{ preset.gramsAlcohol }} g alkoholu / ks
                    </div>
                  </div>
                  <div class="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      (click)="adjustDrink(preset.id, -1)"
                      [disabled]="qty === 0"
                      aria-label="Odobrať nápoj"
                      class="flex h-7 w-7 items-center justify-center rounded border border-[#0F1D36]/60 bg-[#FBF9F5] text-sm font-semibold text-[#0F1D36] hover:border-[#0F1D36] disabled:opacity-40"
                    >
                      −
                    </button>
                    <span class="w-6 text-center font-mono-tabular text-sm font-semibold text-[#0F1D36]">
                      {{ qty }}
                    </span>
                    <button
                      type="button"
                      (click)="adjustDrink(preset.id, 1)"
                      aria-label="Pridať nápoj"
                      class="flex h-7 w-7 items-center justify-center rounded border border-[#0F1D36]/60 bg-[#FBF9F5] text-sm font-semibold text-[#0F1D36] hover:border-[#0F1D36]"
                    >
                      +
                    </button>
                  </div>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Right 7 Cols: Results, SVG Decay Curve & Actions -->
        <div class="space-y-6 lg:col-span-7">
          <!-- KPI Summary Card -->
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-4">
              <div class="flex items-center gap-2 text-xs">
                @if (peakPermille() >= 1.0) {
                  <mat-icon class="text-[18px] text-[#991B1B]">gavel</mat-icon>
                  <span class="font-semibold text-[#991B1B]">Modelový odhad nad 1,00 ‰ — nejde o právne posúdenie</span>
                } @else if (peakPermille() > 0) {
                  <mat-icon class="text-[18px] text-[#B45309]">schedule</mat-icon>
                  <span class="font-semibold text-[#B45309]">Modelový odhad alkoholu — nejde o právne posúdenie</span>
                } @else if (hasDrinks()) {
                  <mat-icon class="text-[18px] text-[#B45309]">warning</mat-icon>
                  <span class="font-semibold text-[#B45309]">Odhad vychádza na nulu, hoci ste zadali alkohol</span>
                } @else {
                  <mat-icon class="text-[18px] text-slate-500">info</mat-icon>
                  <span class="font-semibold text-slate-600">Bez zadaného alkoholu</span>
                }
              </div>
              <span class="font-mono-tabular text-xs text-slate-500">
                Rýchlosť odbúravania: {{ eliminationRate().toFixed(2) }} ‰ / hod.
              </span>
            </div>

            <div class="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4">
                <div class="text-xs text-slate-500">Odhadované maximum v krvi</div>
                <div
                  class="mt-1 font-mono-tabular text-2xl font-bold"
                  [class.text-[#991B1B]]="peakPermille() >= 1.0"
                  [class.text-[#0F1D36]]="peakPermille() < 1.0"
                >
                  {{ peakPermille().toFixed(2) }} ‰
                </div>
                <div class="mt-0.5 font-mono-tabular text-xs text-slate-600">
                  ≈ {{ peakMgl().toFixed(2) }} mg/l v dychu
                </div>
              </div>

              <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4">
                <div class="text-xs text-slate-500">Orientačný čas na 0,00 ‰</div>
                <div class="mt-1 font-mono-tabular text-2xl font-bold text-[#B45309]">
                  {{ soberClockLabel() }}
                </div>
                <div class="mt-0.5 text-xs text-slate-600">
                  {{ soberDaySuffix() }}
                </div>
              </div>

              <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4">
                <div class="text-xs text-slate-500">Celková doba odbúravania</div>
                <div class="mt-1 font-mono-tabular text-2xl font-bold text-[#0F1D36]">
                  {{ hoursToSoberText() }}
                </div>
                <div class="mt-0.5 text-xs text-slate-600">
                  od začiatku konzumácie ({{ startTime() }})
                </div>
              </div>
            </div>

            @if (hasDrinks() && peakPermille() === 0) {
              <p class="mt-4 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3 text-xs leading-relaxed text-[#92400E]">
                Model pri tomto množstve ukazuje 0,00 ‰. To neznamená, že v krvi nie je žiadny alkohol, a neznamená to ani, že môžete šoférovať.
              </p>
            }

            <!-- SVG Alcohol Decay Curve -->
            <div class="mt-6 border-t border-[#E5E0D5] pt-5">
              <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                <h3 class="font-serif-editorial text-lg font-semibold text-[#0F1D36]">
                  Časová krivka odbúravania alkoholu
                </h3>
                <div class="flex items-center gap-4 text-[11px] text-slate-600">
                  <span class="flex items-center gap-1.5">
                    <span class="inline-block h-0.5 w-4 bg-[#0F1D36]"></span>
                    Odhadovaná hladina (‰)
                  </span>
                  <span class="flex items-center gap-1.5">
                    <span class="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#991B1B]"></span>
                    Orientačná referenčná hodnota (1,00 ‰)
                  </span>
                </div>
              </div>

              <div class="mt-4 overflow-x-auto">
                <svg
                  viewBox="0 0 640 230"
                  class="w-full min-w-[290px] h-auto"
                  role="img"
                  aria-label="Graf odbúravania alkoholu v čase"
                >
                  <!-- Horizontal Grid Lines -->
                  @for (tick of yAxisTicks(); track tick.value) {
                    <line
                      x1="48"
                      [attr.y1]="tick.y"
                      x2="616"
                      [attr.y2]="tick.y"
                      stroke="#E5E0D5"
                      stroke-width="1"
                    />
                    <text
                      x="42"
                      [attr.y]="tick.y + 4"
                      text-anchor="end"
                      class="fill-slate-500 text-[10px]"
                      style="font-family: 'JetBrains Mono', monospace;"
                    >
                      {{ tick.label }}
                    </text>
                  }

                  <!-- 1.00 permille Criminal Threshold Reference Line -->
                  @if (criminalThresholdY() !== null) {
                    <line
                      x1="48"
                      [attr.y1]="criminalThresholdY()"
                      x2="616"
                      [attr.y2]="criminalThresholdY()"
                      stroke="#991B1B"
                      stroke-width="1.5"
                      stroke-dasharray="5 4"
                    />
                    <text
                      x="612"
                      [attr.y]="(criminalThresholdY() ?? 0) - 5"
                      text-anchor="end"
                      class="fill-[#991B1B] text-[10px] font-semibold"
                      style="font-family: 'JetBrains Mono', monospace;"
                    >
                      1,00 ‰ (orientačne)
                    </text>
                  }

                  <!-- Filled area under curve -->
                  @if (svgAreaPath()) {
                    <path [attr.d]="svgAreaPath()" fill="#0F1D36" fill-opacity="0.08" />
                  }

                  <!-- Main Curve Path -->
                  @if (svgLinePath()) {
                    <path
                      [attr.d]="svgLinePath()"
                      fill="none"
                      stroke="#0F1D36"
                      stroke-width="2.5"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  }

                  <!-- Data Points & X-axis labels -->
                  @for (pt of curvePoints(); track pt.hourOffset; let idx = $index) {
                    @if (idx % labelStride() === 0 || idx === curvePoints().length - 1) {
                      <circle
                        [attr.cx]="pt.x"
                        [attr.cy]="pt.y"
                        r="3.5"
                        [attr.fill]="pt.permille >= 1.0 ? '#991B1B' : pt.permille > 0 ? '#B45309' : '#166534'"
                      />
                      <text
                        [attr.x]="pt.x"
                        y="214"
                        text-anchor="middle"
                        class="fill-slate-600 text-[10px]"
                        style="font-family: 'JetBrains Mono', monospace;"
                      >
                        {{ pt.clockLabel }}
                      </text>
                    }
                  }
                </svg>
              </div>
            </div>

            <!-- Hourly Breakdown Table (Compact, Tabular) -->
            <div class="mt-6 border-t border-[#E5E0D5] pt-5">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Hodinový prehľad zostatkového alkoholu
              </h3>
              <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                @for (pt of keyHourlySnapshots(); track pt.hourOffset) {
                  <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3">
                    <div class="font-mono-tabular text-xs font-semibold text-[#0F1D36]">
                      {{ pt.clockLabel }} (+{{ pt.hourOffset }} h)
                    </div>
                    <div
                      class="mt-1 font-mono-tabular text-sm font-bold"
                      [class.text-[#991B1B]]="pt.permille >= 1.0"
                      [class.text-[#B45309]]="pt.permille > 0 && pt.permille < 1.0"
                      [class.text-slate-600]="pt.permille === 0"
                    >
                      {{ pt.permille.toFixed(2) }} ‰
                    </div>
                    <div class="font-mono-tabular text-[11px] text-slate-500">
                      {{ pt.mgl.toFixed(2) }} mg/l
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Ďalšie kroky: odhad modelu sa nikam neprenáša, nameranú hodnotu zadáva vodič -->
          <div class="rounded-xl border border-[#E5E0D5] bg-[#0F1D36] p-6 text-white">
            <div class="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Nadväzujúce kroky pre vodiča
            </div>
            <h3 class="mt-1 font-serif-editorial text-xl font-semibold">
              Riešite už policajnú kontrolu alebo potrebujete ďalšie informácie?
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-stone-300">
              Tento odhad nie je meranie, preto ho do Kalkulačky vrátenia vodičského preukazu neprenášame. Ak vás kontrolovala polícia, zadajte tam hodnotu z potvrdenia alebo záznamu o meraní.
            </p>
            <div class="mt-5 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              <a
                routerLink="/kalkulacka"
                class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-[#92400E]"
              >
                <mat-icon class="text-[18px] shrink-0">calculate</mat-icon>
                <span>Zadať nameranú hodnotu do Kalkulačky VP</span>
              </a>

              <a
                routerLink="/riesenia"
                class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-white/50 bg-white/10 px-4 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <mat-icon class="text-[18px] shrink-0">verified</mat-icon>
                <span>Porovnať alkohol testery</span>
              </a>

              <a
                routerLink="/poradna/zostatkovy-alkohol-rano-po-oslave"
                class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-white/50 px-4 py-2.5 text-center text-xs font-semibold text-stone-200 transition-colors hover:bg-white/10"
              >
                <mat-icon class="text-[18px] shrink-0">menu_book</mat-icon>
                <span>Prečo káva nezrýchľuje odbúravanie</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AlcoholCalculatorPage {
  private readonly seoMeta = inject(SeoMeta);

  readonly presets = DRINK_PRESETS;

  readonly gender = signal<'male' | 'female'>('male');
  readonly weightKg = signal<number>(82);
  readonly startTime = signal<string>('20:00');
  readonly drinkingDurationHours = signal<number>(3);
  readonly fullStomach = signal<boolean>(true);
  readonly slowMetabolismSafety = signal<boolean>(true);

  readonly drinkCounts = signal<Record<string, number>>({
    beer10: 0,
    beer12: 3,
    wine: 0,
    spirit40: 1,
    spirit52: 0,
    radler: 0,
  });

  constructor() {
    this.seoMeta.updatePageMeta({
      title: 'Kalkulačka odbúravania alkoholu (zostatkový alkohol) — zadrzanyvodicak.sk',
      description:
        'Modelový odhad odbúravania alkoholu s hodinovým grafom. Model neurčuje bezpečný čas na jazdu ani právnu kvalifikáciu.',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Kalkulačka odbúravania alkoholu — zadrzanyvodicak.sk',
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'All',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
      },
    });
  }

  readonly totalGramsAlcohol = computed(() => {
    const counts = this.drinkCounts();
    return this.presets.reduce((sum, item) => sum + (counts[item.id] || 0) * item.gramsAlcohol, 0);
  });

  readonly hasDrinks = computed(() => this.totalGramsAlcohol() > 0);

  readonly eliminationRate = computed(() => {
    const base = this.gender() === 'male' ? 0.12 : 0.1;
    return this.slowMetabolismSafety() ? base * 0.8 : base;
  });

  readonly rawPoints = computed(() => {
    const grams = this.totalGramsAlcohol();
    const weight = Math.max(40, this.weightKg());
    const r = this.gender() === 'male' ? 0.68 : 0.55;
    const stomachFactor = this.fullStomach() ? 0.88 : 1.0;
    const elim = this.eliminationRate();
    const duration = Math.max(1, this.drinkingDurationHours());

    if (grams <= 0) {
      return [
        { hourOffset: 0, permille: 0, mgl: 0 },
        { hourOffset: 1, permille: 0, mgl: 0 },
      ];
    }

    const theoreticalTotalPermille = (grams * stomachFactor) / (weight * r);
    // Bez horného limitu: krivka končí až pri nulovej hladine, aj keď to trvá dlhšie ako 24 hodín.
    // Nikdy však neskončí skôr, než sa skončí zadané pitie.
    const totalHoursNeeded = Math.max(duration, Math.ceil(theoreticalTotalPermille / elim) + 1);
    const points: { hourOffset: number; permille: number; mgl: number }[] = [];

    for (let h = 0; h <= totalHoursNeeded; h++) {
      // Gradual intake during drinkingDurationHours, continuous elimination once alcohol enters bloodstream
      const consumedFraction = Math.min(1, h / duration);
      const accumulatedPermille = theoreticalTotalPermille * consumedFraction;
      const eliminated = h > 0 ? Math.max(0, h - 0.35) * elim : 0;
      const currentPermille = Math.max(0, Number((accumulatedPermille - eliminated).toFixed(2)));
      const currentMgl = Number((currentPermille / 2.083).toFixed(2));
      points.push({
        hourOffset: h,
        permille: currentPermille,
        mgl: currentMgl,
      });
      if (h >= duration && currentPermille === 0) {
        break;
      }
    }

    return points;
  });

  readonly peakPermille = computed(() => {
    return this.rawPoints().reduce((max, p) => Math.max(max, p.permille), 0);
  });

  readonly peakMgl = computed(() => Number((this.peakPermille() / 2.083).toFixed(2)));

  readonly totalHoursToSober = computed(() => {
    const pts = this.rawPoints();
    if (this.totalGramsAlcohol() <= 0) {
      return 0;
    }
    const last = pts[pts.length - 1];
    return last ? last.hourOffset : 0;
  });

  readonly hoursToSoberText = computed(() => {
    const h = this.totalHoursToSober();
    if (h === 0) {
      return '0 hodín';
    }
    if (h === 1) {
      return 'cca 1 hodina';
    }
    if (h <= 4) {
      return `cca ${h} hodiny`;
    }
    return `cca ${h} hodín`;
  });

  readonly soberClockLabel = computed(() => {
    if (!this.hasDrinks()) {
      return '—';
    }
    return this.formatClockOffset(this.startTime(), this.totalHoursToSober()).clock;
  });

  readonly soberDaySuffix = computed(() => {
    if (!this.hasDrinks()) {
      return 'Nezadali ste žiadny nápoj';
    }
    const info = this.formatClockOffset(this.startTime(), this.totalHoursToSober());
    if (info.dayOffset === 0) {
      return 'V rovnaký deň';
    }
    if (info.dayOffset === 1) {
      return 'Nasledujúci deň (zajtra)';
    }
    return `O ${info.dayOffset} ${info.dayOffset >= 5 ? 'dní' : 'dni'}`;
  });

  readonly maxChartY = computed(() => {
    return Math.max(1.25, Math.ceil((this.peakPermille() + 0.25) * 4) / 4);
  });

  readonly curvePoints = computed<CurvePoint[]>(() => {
    const pts = this.rawPoints();
    const maxY = this.maxChartY();
    const chartLeft = 48;
    const chartRight = 616;
    const chartTop = 24;
    const chartBottom = 192;
    const maxIndex = Math.max(1, pts.length - 1);

    return pts.map((p, idx) => {
      const x = chartLeft + (idx / maxIndex) * (chartRight - chartLeft);
      const y = chartBottom - (p.permille / maxY) * (chartBottom - chartTop);
      return {
        hourOffset: p.hourOffset,
        clockLabel: this.formatClockOffset(this.startTime(), p.hourOffset).clock,
        permille: p.permille,
        mgl: p.mgl,
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
      };
    });
  });

  readonly yAxisTicks = computed(() => {
    const maxY = this.maxChartY();
    const chartTop = 24;
    const chartBottom = 192;
    const steps = 4;
    const result: { value: number; label: string; y: number }[] = [];
    for (let i = 0; i <= steps; i++) {
      const val = (maxY / steps) * i;
      const y = chartBottom - (val / maxY) * (chartBottom - chartTop);
      result.push({
        value: val,
        label: `${val.toFixed(2)} ‰`,
        y: Number(y.toFixed(1)),
      });
    }
    return result;
  });

  readonly criminalThresholdY = computed<number | null>(() => {
    const maxY = this.maxChartY();
    if (maxY < 1.0) {
      return null;
    }
    const chartTop = 24;
    const chartBottom = 192;
    return Number((chartBottom - (1.0 / maxY) * (chartBottom - chartTop)).toFixed(1));
  });

  readonly svgLinePath = computed(() => {
    const pts = this.curvePoints();
    if (pts.length < 2) {
      return '';
    }
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  });

  readonly svgAreaPath = computed(() => {
    const pts = this.curvePoints();
    if (pts.length < 2) {
      return '';
    }
    const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    const last = pts[pts.length - 1];
    const first = pts[0];
    return `${line} L ${last.x} 192 L ${first.x} 192 Z`;
  });

  readonly labelStride = computed(() => {
    const len = this.curvePoints().length;
    if (len <= 8) return 1;
    if (len <= 14) return 2;
    // Dlhá krivka: najviac okolo 12 popiskov osi, aby sa čísla neprekrývali.
    return Math.ceil(len / 12);
  });

  /** Najviac 8 riadkov; posledný riadok je vždy bod nulovej hladiny (koniec odbúravania). */
  readonly keyHourlySnapshots = computed(() => {
    const pts = this.curvePoints();
    if (pts.length <= 8) {
      return pts;
    }
    const last = pts.length - 1;
    const stride = Math.ceil(last / 7);
    const picked = pts.filter((_, i) => i < last && i % stride === 0);
    return [...picked, pts[last]];
  });

  adjustDrink(id: string, delta: number): void {
    this.drinkCounts.update((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(20, (prev[id] || 0) + delta)),
    }));
  }

  onWeightInput(event: Event): void {
    const val = Number((event.target as HTMLInputElement).value);
    if (!Number.isNaN(val)) {
      this.weightKg.set(val);
    }
  }

  onStartTimeChange(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    if (val) {
      this.startTime.set(val);
    }
  }

  onDurationChange(event: Event): void {
    const val = Number((event.target as HTMLSelectElement).value);
    if (!Number.isNaN(val)) {
      this.drinkingDurationHours.set(val);
    }
  }

  resetAll(): void {
    this.drinkCounts.set({
      beer10: 0,
      beer12: 0,
      wine: 0,
      spirit40: 0,
      spirit52: 0,
      radler: 0,
    });
  }

  private formatClockOffset(startTime: string, addHours: number): { clock: string; dayOffset: number } {
    const [hStr, mStr] = startTime.split(':');
    const startH = Number(hStr) || 20;
    const startM = Number(mStr) || 0;
    const totalMinutes = startH * 60 + startM + addHours * 60;
    const dayOffset = Math.floor(totalMinutes / (24 * 60));
    const remMinutes = ((totalMinutes % (24 * 60)) + 24 * 60) % (24 * 60);
    const hh = String(Math.floor(remMinutes / 60)).padStart(2, '0');
    const mm = String(remMinutes % 60).padStart(2, '0');
    return { clock: `${hh}:${mm}`, dayOffset };
  }
}
