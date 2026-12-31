import { ChangeDetectionStrategy, Component, computed, HostListener, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import {
  AlcoholUnit,
  CalculationInput,
  DocumentTemplateId,
  RETENTION_REASON_GROUPS,
  RETENTION_REASON_LABELS,
  RetentionReason,
  SLOVAK_REGIONS,
  SlovakRegion,
} from '../core/legal-data';

@Component({
  selector: 'app-calculator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
      <!-- Page Header -->
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
              <span class="font-semibold text-[#B45309]">Bezplatný diagnostický nástroj</span>
              <span aria-hidden="true">·</span>
              <span>§ 70 a § 71 zákona č. 8/2009 Z. z.</span>
              <span aria-hidden="true">·</span>
              <span>§ 289 Trestného zákona</span>
            </div>
            <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
              Kalkulačka vrátenia vodičského preukazu, lehôt a nákladov
            </h1>
            <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
              Zadajte okolnosti zadržania vodičského preukazu. Výsledky, termíny aj náklady sú iba orientačné a nenahrádzajú rozhodnutie úradu ani individuálnu právnu radu.
            </p>
          </div>

          <div class="inline-flex max-w-full overflow-x-auto items-center gap-1 rounded-lg border border-[#E5E0D5] bg-white p-1 self-start shrink-0">
            <span
              class="inline-flex min-h-11 items-center rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              Kalkulačka vrátenia VP
            </span>
            <a
              routerLink="/alkohol-kalkulacka"
              class="inline-flex items-center rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:text-[#0F1D36] whitespace-nowrap shrink-0"
            >
              Zostatkový alkohol
            </a>
          </div>
        </div>
      </div>

      <!-- Main Split Grid -->
      <div class="mt-6 sm:mt-8 grid grid-cols-1 items-start gap-6 sm:gap-8 lg:grid-cols-12">
        <!-- Left 5 Cols: Reactive Form Inputs -->
        <form
          [formGroup]="calcForm"
          (ngSubmit)="saveAndSyncToCase()"
          [class]="
            wizardMode() && wizardStep() !== 5
              ? 'mx-auto w-full max-w-2xl rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-6 shadow-sm lg:col-span-12'
              : 'rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-6 shadow-sm lg:col-span-5'
          "
        >
          <div class="flex items-center justify-between border-b border-[#E5E0D5] pb-4">
            <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">
              Vstupné parametre prípadu
            </h2>
            <button
              type="button"
              (click)="resetToDefault()"
              class="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0F1D36]"
            >
              <mat-icon class="text-[16px]">restart_alt</mat-icon>
              <span>Resetovať</span>
            </button>
          </div>

          <div class="mt-4 flex flex-wrap gap-3 text-sm">
            <button type="button" (click)="wizardMode.set(true)" [attr.aria-pressed]="wizardMode()" class="font-semibold text-[#0F1D36] underline">Sprievodca krok za krokom</button>
            <button type="button" (click)="wizardMode.set(false)" [attr.aria-pressed]="!wizardMode()" class="font-semibold text-[#0F1D36] underline">Úplný formulár</button>
          </div>
          @if (wizardMode()) {
            <div class="mt-4 rounded-lg bg-[#FBF9F5] p-4" aria-live="polite">
              <p class="text-xs font-semibold uppercase text-[#B45309]">Krok {{ wizardStep() + 1 }} z 6</p>
              <h3 class="mt-1 text-lg font-semibold text-[#0F1D36]">{{ wizardTitles[wizardStep()] }}</h3>
              <p class="mt-1 text-sm text-slate-600">{{ wizardDescriptions[wizardStep()] }}</p>
            </div>
          }
          <div class="mt-5 space-y-5">
            <!-- Dôvod zadržania -->
            <div [hidden]="wizardMode() && wizardStep() !== 0">
              <label for="reason-select" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                1. Hlavný dôvod zadržania preukazu
              </label>
              <select
                id="reason-select"
                formControlName="reason"
                (change)="onFormChange()"
                class="mt-1.5 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3.5 py-2.5 text-sm font-medium text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              >
                @for (group of reasonGroups; track group.id) {
                  <optgroup [label]="group.label">
                    @for (reason of group.reasons; track reason) {
                      <option [value]="reason">{{ reasonLabels[reason] }}</option>
                    }
                  </optgroup>
                }
              </select>
            </div>

            <!-- Alkohol hodnoty (len ak je dôvod alcohol) -->
            @if (currentInput().reason === 'alcohol') {
              <div [hidden]="wizardMode() && wizardStep() !== 1" class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <label for="alcohol-input" class="text-xs font-semibold uppercase tracking-wider text-[#0F1D36]">
                    Nameraná hodnota alkoholu
                  </label>
                  <div class="flex items-center gap-1 rounded-md bg-stone-200/70 p-0.5">
                    <button
                      type="button"
                      (click)="setUnit('permille')"
                      [class]="
                        currentInput().alcoholUnit === 'permille'
                          ? 'rounded bg-white px-2.5 py-1 text-xs font-semibold text-[#0F1D36] shadow-xs'
                          : 'px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-[#0F1D36]'
                      "
                    >
                      Promile (‰)
                    </button>
                    <button
                      type="button"
                      (click)="setUnit('mgl')"
                      [class]="
                        currentInput().alcoholUnit === 'mgl'
                          ? 'rounded bg-white px-2.5 py-1 text-xs font-semibold text-[#0F1D36] shadow-xs'
                          : 'px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-[#0F1D36]'
                      "
                    >
                      mg/l v dychu
                    </button>
                  </div>
                </div>

                <div class="mt-3 flex flex-wrap items-center gap-3">
                  <input
                    id="alcohol-input"
                    type="number"
                    step="0.05"
                    min="0"
                    max="5"
                    formControlName="alcoholValue"
                    (input)="onFormChange()"
                    class="w-28 sm:w-32 rounded-lg border border-[#0F1D36]/60 bg-white px-3 py-2 font-mono-tabular text-base font-semibold text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                  />
                  <span class="text-xs text-slate-600">
                    @if (currentInput().alcoholValue <= 0) {
                      Zadajte hodnotu z potvrdenia alebo záznamu o meraní, nie odhad.
                    } @else if (currentInput().alcoholUnit === 'permille') {
                      ‰ (zodpovedá cca
                      <strong class="font-mono-tabular text-[#0F1D36]">
                        {{ (currentInput().alcoholValue / 2.083).toFixed(2) }} mg/l
                      </strong>
                      v dychu)
                    } @else {
                      mg/l (zodpovedá cca
                      <strong class="font-mono-tabular text-[#0F1D36]">
                        {{ (currentInput().alcoholValue * 2.083).toFixed(2) }} ‰
                      </strong>
                      v krvi)
                    }
                  </span>
                </div>

                <!-- Quick preset buttons -->
                <div class="mt-3 flex flex-wrap items-center gap-1.5">
                  <span class="text-[11px] text-slate-500">Rýchla voľba:</span>
                  <button
                    type="button"
                    (click)="setQuickAlcohol(0.30, 'permille')"
                    class="rounded border border-[#0F1D36]/60 bg-white px-2 py-0.5 font-mono-tabular text-xs text-slate-700 hover:border-[#0F1D36]"
                  >
                    0,30 ‰
                  </button>
                  <button
                    type="button"
                    (click)="setQuickAlcohol(0.75, 'permille')"
                    class="rounded border border-[#0F1D36]/60 bg-white px-2 py-0.5 font-mono-tabular text-xs text-slate-700 hover:border-[#0F1D36]"
                  >
                    0,75 ‰
                  </button>
                  <button
                    type="button"
                    (click)="setQuickAlcohol(0.48, 'mgl')"
                    class="rounded border border-[#0F1D36]/60 bg-white px-2 py-0.5 font-mono-tabular text-xs text-[#991B1B] hover:border-[#991B1B]"
                  >
                    0,48 mg/l (1,00 ‰)
                  </button>
                  <button
                    type="button"
                    (click)="setQuickAlcohol(1.40, 'permille')"
                    class="rounded border border-[#0F1D36]/60 bg-white px-2 py-0.5 font-mono-tabular text-xs text-[#991B1B] hover:border-[#991B1B]"
                  >
                    1,40 ‰
                  </button>
                </div>
              </div>
            }

            <!-- Dátum zadržania a Kraj -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div [hidden]="wizardMode() && wizardStep() !== 2">
                <label for="date-input" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  2. Dátum zadržania VP
                </label>
                <input
                  id="date-input"
                  type="date"
                  formControlName="retentionDate"
                  (change)="onFormChange()"
                  class="mt-1.5 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>

              <div [hidden]="wizardMode() && wizardStep() !== 4">
                <label for="region-input" class="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  3. Kraj konania (ODI)
                </label>
                <select
                  id="region-input"
                  formControlName="region"
                  (change)="onFormChange()"
                  class="mt-1.5 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                >
                  @for (reg of regions; track reg) {
                    <option [value]="reg">{{ reg }}</option>
                  }
                </select>
              </div>
            </div>

            <!-- Dĺžka zákazu v mesiacoch (ak nie je § 71 pokuta) -->
            @if (currentInput().reason !== 'unpaid_fine') {
              <div [hidden]="wizardMode() && wizardStep() !== 3">
                <p class="text-sm text-slate-600">Zadajte len dĺžku zákazu podľa rozhodnutia. Ak zákaz ešte nebol uložený alebo jeho dĺžku nepoznáte, ponechajte 0; aplikácia ju neodhadne.</p>
                <div class="flex items-center justify-between">
                  <label for="ban-months" class="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    4. Dĺžka uloženého zákazu (v mesiacoch)
                  </label>
                  <span class="font-mono-tabular text-sm font-semibold text-[#0F1D36]">
                    {{ currentInput().imposedBanMonths }} mes.
                  </span>
                </div>
                <input
                  id="ban-months"
                  type="range"
                  min="0"
                  max="60"
                  step="1"
                  formControlName="imposedBanMonths"
                  (input)="onFormChange()"
                  class="mt-2 w-full accent-[#B45309]"
                />
                <div class="mt-1 flex justify-between font-mono-tabular text-[11px] text-slate-500">
                  <span>0 — neznáme</span>
                  <span>12 mes. (1 rok)</span>
                  <span>24 mes. (2 roky)</span>
                  <span>60 mes.</span>
                </div>
              </div>
            }

            <!-- Doplnkové okolnosti -->
            <div class="space-y-2.5 border-t border-[#E5E0D5] pt-4">
              <label [hidden]="wizardMode() && wizardStep() !== 2" class="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                <input
                  id="temp-driving-allowed"
                  type="checkbox"
                  formControlName="tempDrivingAllowed"
                  (change)="onFormChange()"
                  class="mt-0.5 rounded border-[#0F1D36]/60 accent-[#0F1D36]"
                />
                <span>V potvrdení mám povolenú ďalšiu jazdu (§ 70 ods. 4 alebo § 71 ods. 2)</span>
              </label>

              <label [hidden]="wizardMode() && wizardStep() !== 3" class="flex cursor-pointer items-start gap-2.5 text-xs text-slate-700">
                <input
                  id="repeat-offense-12-months"
                  type="checkbox"
                  formControlName="repeatOffenseIn12Months"
                  (change)="onFormChange()"
                  class="mt-0.5 rounded border-[#0F1D36]/60 accent-[#0F1D36]"
                />
                <span>Ide o opakovaný závažný priestupok za posledných 12 mesiacov</span>
              </label>
            </div>

            @if (wizardMode() && wizardStep() === 5) {
              <div class="rounded-lg border border-[#E5E0D5] p-4 text-sm text-slate-700">
                <p>Dátum zadržania: {{ currentInput().retentionDate }} · Kraj: {{ currentInput().region }}</p>
                <p class="mt-2">{{ liveResult().classificationTitle }}</p>
                <p class="mt-2">Dĺžka zákazu: {{ currentInput().imposedBanMonths ? currentInput().imposedBanMonths + ' mesiacov (zadaný údaj)' : 'neznáma — bez odhadu' }}.</p>
                <p class="mt-2">Pred potvrdením si overte všetky odpovede. Termíny a výsledky nie sú právnym posúdením.</p>
              </div>
            }
            @if (wizardError()) { <p role="alert" class="text-sm font-semibold text-[#991B1B]">{{ wizardError() }}</p> }
            @if (wizardMode()) {
              <div class="flex gap-3">
                <button type="button" [disabled]="wizardStep() === 0" (click)="previousStep()" class="rounded-lg border border-[#0F1D36] px-4 py-2 text-sm font-semibold text-[#0F1D36] disabled:opacity-40">Späť</button>
                @if (wizardStep() < 5) { <button type="button" (click)="nextStep()" class="rounded-lg bg-[#0F1D36] px-4 py-2 text-sm font-semibold text-white">Ďalej</button> }
              </div>
            }
            <button
              [hidden]="wizardMode() && wizardStep() !== 5"
              type="submit"
              class="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#92400E]"
            >
              <mat-icon class="text-[20px]">bookmark_add</mat-icon>
              <span>Uložiť výpočet a harmonogram do Môj prípad</span>
            </button>
          </div>
        </form>

        <!-- Right 7 Cols: Live Calculation Result & Action Flow -->
        <div [hidden]="wizardMode() && wizardStep() !== 5" class="space-y-6 lg:col-span-7">
          <p class="rounded-lg border border-[#E5E0D5] bg-white p-4 text-sm text-slate-700">Všetky výsledky a termíny sú orientačné. Overte ich s príslušným orgánom alebo odborníkom.</p>
          <!-- Primary Qualification Banner -->
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-4">
              <div class="flex items-center gap-2 text-xs">
                @if (liveResult().classification === 'trestny_cin' || liveResult().classification === 'nejasna') {
                  <mat-icon class="text-[18px] text-[#991B1B]">warning</mat-icon>
                  <span class="font-semibold text-[#991B1B]">Možné právne následky — vyžaduje individuálne posúdenie</span>
                } @else if (liveResult().classification === 'priestupok') {
                  <mat-icon class="text-[18px] text-[#B45309]">gavel</mat-icon>
                  <span class="font-semibold text-[#B45309]">Možné správne alebo priestupkové konanie</span>
                } @else {
                  <mat-icon class="text-[18px] text-[#166534]">info</mat-icon>
                  <span class="font-semibold text-[#166534]">Administratívny režim zadržania</span>
                }
                <span aria-hidden="true" class="text-slate-400">·</span>
                <span class="text-slate-600">{{ liveResult().legalSection }}</span>
              </div>
              <span class="font-mono-tabular text-xs text-slate-500">
                Kraj: {{ currentInput().region }}
              </span>
            </div>

            <h2 class="mt-4 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
              {{ liveResult().classificationTitle }}
            </h2>
            <p class="mt-2 text-sm leading-relaxed text-slate-700">
              {{ liveResult().summaryAdvice }}
            </p>

            <!-- Key Calculated Dates & Sanctions Table -->
            <div class="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4">
                <div class="text-xs text-slate-500">Orientačná sankcia / pokuta</div>
                <div class="mt-1 font-mono-tabular text-base font-semibold text-[#0F1D36]">
                  {{ liveResult().fineRangeEur }}
                </div>
              </div>

              <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4">
                <div class="text-xs text-slate-500">Rozpätie zákazu činnosti</div>
                <div class="mt-1 font-mono-tabular text-base font-semibold text-[#0F1D36]">
                  {{ liveResult().banRangeText }}
                </div>
              </div>

              <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4">
                <div class="text-xs text-slate-500">Lehoty a ďalší postup</div>
                <p class="mt-1 text-sm font-semibold text-[#0F1D36]">Overte podľa potvrdenia a rozhodnutia príslušného orgánu.</p>
                <p class="mt-1 text-xs text-slate-600">Rozhodnutie o zadržaní sa nevydáva vo všetkých prípadoch; lehota na úhradu pokuty sa posudzuje osobitne.</p>
              </div>

              <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4">
                <div class="text-xs text-slate-500">Žiadosť po polovici zákazu</div>
                <p class="mt-1 text-sm font-semibold text-[#0F1D36]">Dátum ani nárok nemožno určiť z dátumu zadržania.</p>
                <p class="mt-1 text-xs text-slate-600">Začiatok výkonu, započítanie zadržania a výnimky overte podľa rozhodnutia a zákona.</p>
              </div>
            </div>

            <!-- Mandatory Requirements Checklist -->
            <div class="mt-6 border-t border-[#E5E0D5] pt-5">
              <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Možné povinnosti — overte podľa rozhodnutia
              </h3>
              <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div class="flex items-center gap-2.5 text-xs">
                  <mat-icon
                    class="text-[18px]"
                    [class.text-[#B45309]]="liveResult().requiresMedicalExam"
                    [class.text-slate-600]="!liveResult().requiresMedicalExam"
                  >
                    {{ liveResult().requiresMedicalExam ? 'assignment_late' : 'check_circle_outline' }}
                  </mat-icon>
                  <span class="text-slate-700">
                    Lekárske preskúmanie spôsobilosti:
                    <strong class="text-[#0F1D36]">
                      {{ liveResult().requiresMedicalExam ? 'Overte podľa rozhodnutia' : 'Overte individuálne' }}
                    </strong>
                  </span>
                </div>

                <div class="flex items-center gap-2.5 text-xs">
                  <mat-icon
                    class="text-[18px]"
                    [class.text-[#B45309]]="liveResult().requiresPsychEvaluation"
                    [class.text-slate-600]="!liveResult().requiresPsychEvaluation"
                  >
                    {{ liveResult().requiresPsychEvaluation ? 'psychology' : 'check_circle_outline' }}
                  </mat-icon>
                  <span class="text-slate-700">
                    Psychická spôsobilosť (psychotesty):
                    <strong class="text-[#0F1D36]">
                      {{ liveResult().requiresPsychEvaluation ? 'Overte podľa rozhodnutia' : 'Overte individuálne' }}
                    </strong>
                  </span>
                </div>

                <div class="flex items-center gap-2.5 text-xs">
                  <mat-icon
                    class="text-[18px]"
                    [class.text-[#B45309]]="liveResult().requiresExpertCounseling"
                    [class.text-slate-600]="!liveResult().requiresExpertCounseling"
                  >
                    {{ liveResult().requiresExpertCounseling ? 'event_repeat' : 'check_circle_outline' }}
                  </mat-icon>
                  <span class="text-slate-700">
                    Odborné poradenstvo u psychológa:
                    <strong class="text-[#0F1D36]">
                      {{ liveResult().requiresExpertCounseling ? 'Overte podľa rozhodnutia' : 'Overte individuálne' }}
                    </strong>
                  </span>
                </div>

                <div class="flex items-center gap-2.5 text-xs">
                  <mat-icon
                    class="text-[18px]"
                    [class.text-[#B45309]]="liveResult().requiresDrivingSchoolRetest"
                    [class.text-slate-600]="!liveResult().requiresDrivingSchoolRetest"
                  >
                    {{ liveResult().requiresDrivingSchoolRetest ? 'directions_car' : 'check_circle_outline' }}
                  </mat-icon>
                  <span class="text-slate-700">
                    Preskúšanie odbornej spôsobilosti:
                    <strong class="text-[#0F1D36]">
                      {{ liveResult().requiresDrivingSchoolRetest ? 'Overte podľa rozhodnutia' : 'Overte individuálne' }}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Estimated Costs Table -->
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-4">
              <div>
                <h3 class="font-serif-editorial text-lg font-semibold text-[#0F1D36]">
                  Orientačný rozpočet nákladov na návrat vodičského preukazu
                </h3>
                <p class="text-xs text-slate-500">
                  Len príklady možných výdavkov, nie určenie povinných nákladov. Výšku pokuty overte v rozhodnutí.
                </p>
              </div>
              <div class="text-right">
                <div class="text-xs text-slate-500">Súčet vybraných modelových položiek</div>
                <div class="font-mono-tabular text-lg font-semibold text-[#0F1D36]">
                  @if (liveResult().totalEstimatedMaxEur > 0) {
                    {{ liveResult().totalEstimatedMinEur }} € – {{ liveResult().totalEstimatedMaxEur }} €
                  } @else {
                    Závisí od rozhodnutia
                  }
                </div>
              </div>
            </div>

            <div class="mt-4 divide-y divide-[#E5E0D5]">
              @for (item of liveResult().costBreakdown; track item.label) {
                <div class="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                  <div>
                    <div class="text-sm font-medium text-[#0F1D36]">
                      {{ item.label }}
                      <span class="text-xs font-normal text-slate-500">
                        · {{ item.mandatory ? 'Možný náklad podľa prípadu' : 'Voliteľná asistencia' }}
                      </span>
                    </div>
                    <div class="text-xs text-slate-500">{{ item.note }}</div>
                  </div>
                  <div class="font-mono-tabular text-sm font-semibold text-[#0F1D36] shrink-0">
                    {{ item.amountMin }} € – {{ item.amountMax }} €
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Next Conversion Steps Bar -->
          <div class="rounded-xl border border-[#E5E0D5] bg-[#0F1D36] p-6 text-white">
            <div class="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Odporúčaný ďalší krok pre váš prípad
            </div>
            <h3 class="mt-1 font-serif-editorial text-xl font-semibold">
              @if (liveResult().requiresLawyerReview) {
                Overte ďalší postup s odborníkom; vhodnosť podania závisí od rozhodnutia
              } @else {
                Pripravte si formálnu žiadosť o vrátenie vodičského preukazu do PDF
              }
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-stone-300">
              Všetky zadané údaje z kalkulačky automaticky prenesieme do generátora dokumentov alebo do bezplatného dopytu na odborníka vo vašom kraji ({{ currentInput().region }}).
            </p>
            <div class="mt-5 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
              @if (currentInput().reason !== 'execution' && currentInput().reason !== 'tax_debt') {
              <button
                type="button"
                (click)="goToRecommendedDocument(liveResult().recommendedDocumentId)"
                class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-[#92400E]"
              >
                <mat-icon class="text-[18px] shrink-0">description</mat-icon>
                <span>Otvoriť vzor podania a overiť jeho vhodnosť (9 – 19 €)</span>
              </button>
              }

              <a
                routerLink="/odbornici"
                class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-white/50 bg-white/10 px-4 py-2.5 text-center text-xs font-semibold text-white transition-colors hover:bg-white/20"
              >
                <mat-icon class="text-[18px] shrink-0">gavel</mat-icon>
                <span>Bezplatný dopyt na odborníka ({{ currentInput().region }})</span>
              </a>

              <a
                routerLink="/sluzby"
                class="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-lg border border-white/50 px-4 py-2.5 text-center text-xs font-semibold text-stone-200 transition-colors hover:bg-white/10"
              >
                <mat-icon class="text-[18px] shrink-0">support_agent</mat-icon>
                <span>Balíky asistencie (49 € a 99 €)</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CalculatorPage {
  readonly caseState = inject(CaseState);
  private readonly router = inject(Router);
  readonly regions = SLOVAK_REGIONS;
  readonly reasonGroups = RETENTION_REASON_GROUPS;
  readonly reasonLabels = RETENTION_REASON_LABELS;
  readonly wizardMode = signal(true);
  readonly wizardStep = signal(0);
  readonly wizardError = signal('');
  readonly wizardTitles = ['Dôvod zadržania', 'Nameraná hodnota', 'Dátum a povolenie jazdy', 'Zákaz a okolnosti', 'Kraj konania', 'Skontrolujte odpovede'];
  readonly wizardDescriptions = ['Vyberte dôvod podľa potvrdenia alebo rozhodnutia.', 'Zadajte hodnotu a jednotku podľa výsledku merania.', 'Uveďte dátum z potvrdenia a prípadné povolenie dočasnej jazdy.', 'Zadajte známu dĺžku zákazu alebo ponechajte neznámu.', 'Vyberte kraj príslušného orgánu.', 'Pred uložením overte údaje aj orientačný výsledok.'];
  private saved = false;
  private readonly savedInput = this.caseState.activeInput();
  private readonly initialInput: CalculationInput = {
    ...this.savedInput,
    reason: this.caseState.preselectedReason() ?? this.savedInput.reason,
  };
  /** Predvyplní sa iba hodnota, ktorú vodič sám uložil pri prípade s alkoholom. */
  private readonly savedAlcoholValue =
    this.caseState.hasConfirmedCalculation() && this.savedInput.reason === 'alcohol' ? this.savedInput.alcoholValue : null;

  readonly calcForm = new FormGroup({
    reason: new FormControl<RetentionReason>(this.initialInput.reason, {
      nonNullable: true,
    }),
    alcoholValue: new FormControl<number | null>(this.savedAlcoholValue, {
      validators: [Validators.required, Validators.min(0), Validators.max(5)],
    }),
    alcoholUnit: new FormControl<AlcoholUnit>(this.initialInput.alcoholUnit, {
      nonNullable: true,
    }),
    retentionDate: new FormControl<string>(this.caseState.hasConfirmedCalculation() ? this.initialInput.retentionDate : '', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    tempDrivingAllowed: new FormControl<boolean>(this.initialInput.tempDrivingAllowed, {
      nonNullable: true,
    }),
    imposedBanMonths: new FormControl<number>(this.caseState.hasConfirmedCalculation() ? this.initialInput.imposedBanMonths : 0, {
      nonNullable: true,
    }),
    repeatOffenseIn12Months: new FormControl<boolean>(
      this.initialInput.repeatOffenseIn12Months,
      { nonNullable: true }
    ),
    region: new FormControl<SlovakRegion>(this.initialInput.region, {
      nonNullable: true,
    }),
  });

  readonly currentInput = signal<CalculationInput>(this.initialInput);

  constructor() {
    this.onFormChange();
    this.caseState.preselectedReason.set(null);
  }

  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(event: BeforeUnloadEvent): void {
    if (this.calcForm.dirty && !this.saved) event.preventDefault();
  }

  canDeactivate(): boolean {
    return this.saved || !this.calcForm.dirty || typeof window === 'undefined' || window.confirm('Neuložené odpovede sa stratia. Naozaj chcete odísť?');
  }

  previousStep(): void {
    this.wizardError.set('');
    const previous = this.wizardStep() - 1;
    this.wizardStep.set(previous === 1 && this.currentInput().reason !== 'alcohol' ? 0 : Math.max(0, previous));
  }

  nextStep(): void {
    this.onFormChange();
    if (this.wizardStep() === 1 && this.calcForm.controls.alcoholValue.invalid) {
      this.wizardError.set('Zadajte nameranú hodnotu od 0 do 5.');
      return;
    }
    if (this.wizardStep() === 2 && this.calcForm.controls.retentionDate.invalid) {
      this.wizardError.set('Zadajte dátum zadržania.');
      return;
    }
    this.wizardError.set('');
    const next = this.wizardStep() + 1;
    this.wizardStep.set(next === 1 && this.currentInput().reason !== 'alcohol' ? 2 : Math.min(5, next));
  }

  readonly liveResult = computed(() =>
    this.caseState.evaluateCalculation(this.currentInput())
  );

  onFormChange(): void {
    const raw = this.calcForm.getRawValue();
    this.currentInput.set({
      reason: raw.reason,
      alcoholValue: Number(raw.alcoholValue) || 0,
      alcoholUnit: raw.alcoholUnit,
      retentionDate: raw.retentionDate,
      tempDrivingAllowed: raw.tempDrivingAllowed,
      imposedBanMonths: Number(raw.imposedBanMonths) || 0,
      repeatOffenseIn12Months: raw.repeatOffenseIn12Months,
      region: raw.region,
    });
  }

  setUnit(unit: AlcoholUnit): void {
    const current = this.currentInput();
    if (current.alcoholUnit === unit) {
      return;
    }
    this.calcForm.markAsDirty();
    const isEmpty = this.calcForm.controls.alcoholValue.value === null;
    const converted =
      unit === 'mgl'
        ? Number((current.alcoholValue / 2.083).toFixed(2))
        : Number((current.alcoholValue * 2.083).toFixed(2));
    this.calcForm.patchValue({
      alcoholUnit: unit,
      alcoholValue: isEmpty ? null : converted,
    });
    this.onFormChange();
  }

  setQuickAlcohol(val: number, unit: AlcoholUnit): void {
    this.calcForm.markAsDirty();
    this.calcForm.patchValue({
      reason: 'alcohol',
      alcoholValue: val,
      alcoholUnit: unit,
    });
    this.onFormChange();
  }

  resetToDefault(): void {
    this.calcForm.markAsDirty();
    this.calcForm.patchValue({
      reason: 'alcohol',
      alcoholValue: null,
      alcoholUnit: 'permille',
      retentionDate: '',
      tempDrivingAllowed: false,
      imposedBanMonths: 0,
      repeatOffenseIn12Months: false,
      region: 'Bratislavský kraj',
    });
    this.onFormChange();
  }

  saveAndSyncToCase(): void {
    this.onFormChange();
    if (this.calcForm.controls.retentionDate.invalid || (this.currentInput().reason === 'alcohol' && this.calcForm.controls.alcoholValue.invalid)) {
      this.wizardError.set('Vyplňte platný dátum a pri alkohole aj nameranú hodnotu.');
      if (this.wizardMode()) this.wizardStep.set(this.currentInput().reason === 'alcohol' && this.calcForm.controls.alcoholValue.invalid ? 1 : 2);
      return;
    }
    if (this.caseState.hasConfirmedCalculation() && typeof window !== 'undefined' && !window.confirm('Nový výpočet prepíše časovú os a zruší označenia splnených krokov. Pripomienky a dokumenty zostanú zachované. Pokračovať?')) return;
    this.caseState.applyCalculationToCase(this.currentInput());
    this.saved = true;
    this.router.navigate(['/moj-pripad']);
  }

  goToRecommendedDocument(docId: DocumentTemplateId): void {
    this.caseState.preselectedTemplateId.set(docId);
    this.router.navigate(['/dokumenty']);
  }
}
