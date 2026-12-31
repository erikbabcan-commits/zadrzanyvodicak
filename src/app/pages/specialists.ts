import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import { EMAIL_PATTERN, INQUIRY_CONSENT_TEXT, INQUIRY_MESSAGE_MAX } from '../core/submission-mail';
import { DeliveryStatus } from '../shared/delivery-status';
import {
  PartnerInquiry,
  SLOVAK_REGIONS,
  SlovakRegion,
  sortSpecialistsByPlan,
  SpecialistCategory,
  SpecialistProfile,
  SPECIALIST_CATEGORY_LABELS,
  SPECIALISTS_CATALOG,
} from '../core/legal-data';

/** Pevné predplatné za prezentáciu. Nikdy ho neviažte na počet klientov ani na odmenu odborníka. */
export const PARTNER_PLANS = [
  { name: 'Základný zápis', priceEur: 0, features: ['Základný kontakt v katalógu'] },
  {
    name: 'Overený partner (kraj)',
    priceEur: 49,
    features: [
      'Zvýraznený profil, označený ako „Sponzorovaný profil“',
      'Odznak overenia po kontrole zápisu v registri',
      'Priamy dopytový formulár',
    ],
  },
  {
    name: 'Regionálny líder',
    priceEur: 99,
    features: [
      'Všetko z balíka Overený partner',
      'Prednostné umiestnenie pre celý kraj',
      'Zvýraznenie v poradni – pripravíme po dohode',
      'Odborný profilový článok, označený ako „Platená spolupráca“ – pripravíme po dohode',
    ],
  },
] as const;

@Component({
  selector: 'app-specialists',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule, DeliveryStatus],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
      <!-- Page Header -->
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span class="font-semibold text-[#B45309]">Pre vodičov zadarmo</span>
          <span aria-hidden="true">·</span>
          <span>Dopravní advokáti, psychológovia, posudkoví lekári a autoškoly</span>
        </div>
        <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
          Odborníci pre vodičov podľa kraja
        </h1>
        <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Vyhľadávanie aj odoslanie dopytu je pre vodičov bezplatné. Na službe, termíne a cene sa dohodnete priamo s odborníkom a platíte priamo jemu. EB-EU s. r. o. nie je advokátska kancelária a neposkytuje právne služby.
        </p>
      </div>

      <!-- Interactive Filter Bar (Functional Segmented Buttons + Region Select + Search) -->
      @if (hasSpecialists) {
      <div class="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[#E5E0D5] bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <!-- Segmented Category Tabs -->
        <div class="flex flex-wrap items-center gap-1 rounded-lg bg-[#FBF9F5] p-1">
          <button
            type="button"
            (click)="setCategory('all')"
            [class]="
              selectedCategory() === 'all'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white shadow-xs whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Všetci odborníci ({{ allSpecialists.length }})
          </button>
          <button
            type="button"
            (click)="setCategory('advokat')"
            [class]="
              selectedCategory() === 'advokat'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white shadow-xs whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Dopravní advokáti
          </button>
          <button
            type="button"
            (click)="setCategory('psycholog')"
            [class]="
              selectedCategory() === 'psycholog'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white shadow-xs whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Dopravní psychológovia
          </button>
          <button
            type="button"
            (click)="setCategory('lekar')"
            [class]="
              selectedCategory() === 'lekar'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white shadow-xs whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Posudkoví lekári
          </button>
          <button
            type="button"
            (click)="setCategory('autoskola')"
            [class]="
              selectedCategory() === 'autoskola'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white shadow-xs whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Autoškoly
          </button>
        </div>

        <!-- Region, Search & Low-Income Toggle -->
        <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 w-full lg:w-auto">
          <select
            aria-label="Filter podľa kraja"
            [value]="selectedRegion()"
            (change)="onRegionChange($event)"
            class="w-full sm:w-auto rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 sm:py-1.5 text-xs font-medium text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
          >
            <option value="all">Celé Slovensko (všetky kraje)</option>
            @for (reg of regions; track reg) {
              <option [value]="reg">{{ reg }}</option>
            }
          </select>

          <input
            type="text"
            aria-label="Hľadať podľa mesta alebo mena"
            [value]="searchQuery()"
            (input)="onSearchInput($event)"
            placeholder="Mesto alebo meno..."
            class="w-full sm:w-44 rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 sm:py-1.5 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
          />

          <label class="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              [checked]="onlyLowIncomeFriendly()"
              (change)="toggleLowIncomeFilter()"
              class="rounded accent-[#B45309]"
            />
            <span>Režim Druhý štart (znížená sadzba)</span>
          </label>
        </div>
      </div>

      }

      <!-- Main Split Layout: Left 8 Cols Directory Grid + Right 4 Cols Inquiry Form -->
      <div class="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <!-- Left 8 Cols: Specialist Cards (Minted Directory structure + Counsel editorial style) -->
        <div class="space-y-4 lg:col-span-8">
          @if (!hasSpecialists) {
            <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 sm:p-8">
              <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">Katalóg pripravujeme</h2>
              <p class="mt-2 text-sm leading-relaxed text-slate-600">
                Zverejníme iba odborníkov, ktorí so zápisom súhlasili a ktorých oprávnenie sme overili v príslušnom registri. Zatiaľ nám môžete poslať bezplatný dopyt.
              </p>
              <div class="mt-5 rounded-lg border border-[#B45309]/30 bg-amber-50/60 p-4 text-sm leading-relaxed text-slate-700">
                <strong class="text-[#0F1D36]">Plynie vám lehota?</strong> Nečakajte na našu odpoveď. Odoslanie dopytu lehotu nezastaví. Advokáta si môžete nájsť hneď v oficiálnom
                <a href="https://www.sak.sk/zoznam-advokatov/" target="_blank" rel="noopener noreferrer" class="font-semibold text-[#B45309] underline underline-offset-2 hover:text-[#92400E]">zozname Slovenskej advokátskej komory</a>.
              </div>
            </div>
          } @else if (filteredSpecialists().length === 0) {
            <div class="rounded-xl border border-[#E5E0D5] bg-white p-10 text-center">
              <mat-icon class="text-slate-400">search_off</mat-icon>
              <h3 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Pre zvolené filtre sme nenašli priamu zhodu v katalógu
              </h3>
              <p class="mt-1 text-xs text-slate-600">
                Zrušte obmedzenie kraja alebo nám pošlite bezplatný dopyt cez formulár.
              </p>
              <button
                type="button"
                (click)="resetFilters()"
                class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D36] px-4 py-2 text-xs font-semibold text-white"
              >
                <mat-icon class="text-[16px]">refresh</mat-icon>
                <span>Zobraziť všetkých odborníkov</span>
              </button>
            </div>
          } @else {
            @for (sp of filteredSpecialists(); track sp.id) {
              <div
                data-specialist
                [class]="
                  sp.plan === 'zakladny'
                    ? 'rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs'
                    : 'rounded-xl border-2 border-[#B45309]/50 bg-amber-50/30 p-6 shadow-xs'
                "
              >
                @if (sp.plan !== 'zakladny') {
                  <div class="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                    <span class="rounded bg-[#0F1D36] px-2 py-1 text-white">Sponzorovaný profil</span>
                    <span class="inline-flex items-center gap-1 text-[#166534]"><mat-icon class="text-[16px]">verified</mat-icon> Overený zápis v registri</span>
                  </div>
                }
                <!-- Clean unboxed kicker metadata -->
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div class="flex flex-wrap items-center gap-2">
                    <span class="font-semibold text-[#B45309]">{{ sp.categoryLabel }}</span>
                    <span aria-hidden="true">·</span>
                    <span>{{ sp.city }} ({{ sp.region }})</span>
                    <span aria-hidden="true">·</span>
                    <span class="font-mono-tabular">{{ sp.verifiedBarOrChamberId }}</span>
                  </div>
                  <div class="font-mono-tabular text-xs text-slate-600">
                    Prax {{ sp.experienceYears }} r.
                  </div>
                </div>

                <!-- Title directly after kicker -->
                <h2 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                  {{ sp.name }}
                </h2>
                <p class="mt-1 text-xs font-medium text-slate-700">
                  {{ sp.specialization }}
                </p>

                <ul class="mt-3 space-y-1 text-xs text-slate-600">
                  @for (hl of sp.highlights; track hl) {
                    <li class="flex items-start gap-2">
                      <span aria-hidden="true" class="text-[#B45309]">—</span>
                      <span>{{ hl }}</span>
                    </li>
                  }
                </ul>

                @if (sp.lowIncomeFriendly && sp.lowIncomeNote) {
                  <div class="mt-3 rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-xs text-[#166534]">
                    <strong>Druhý štart za volantom:</strong> {{ sp.lowIncomeNote }}
                  </div>
                }

                <div class="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5E0D5] pt-4">
                  <div>
                    <div class="text-[11px] text-slate-500">Orientačné cenové podmienky</div>
                    <div class="text-xs font-semibold text-[#0F1D36]">{{ sp.priceIndication }}</div>
                  </div>

                  <div class="flex items-center gap-2.5">
                    @if (sp.plan === 'zakladny') {
                      <span class="text-xs text-slate-700">{{ sp.phone }} · {{ sp.email }}</span>
                    } @else {
                    <button
                      type="button"
                      (click)="selectSpecialistForInquiry(sp)"
                      class="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D36] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D] whitespace-nowrap shrink-0"
                    >
                      <mat-icon class="text-[16px]">send</mat-icon>
                      <span>Poslať bezplatný dopyt</span>
                    </button>
                    }
                  </div>
                </div>
              </div>
            }
          }
        </div>

        <!-- Right 4 Cols: Inquiry Form -->
        <div class="lg:col-span-4">
          <div class="lg:sticky lg:top-24 rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-6 shadow-sm">
            <div class="border-b border-[#E5E0D5] pb-4">
              <div class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                Bezplatný dopyt
              </div>
              <h2 class="mt-1 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                @if (targetedSpecialist()) {
                  Dopyt: {{ targetedSpecialist()!.name }}
                } @else {
                  Napíšte, s čím potrebujete pomôcť
                }
              </h2>
              <p class="mt-1 text-xs text-slate-600">
                Za dopyt nič neplatíte a k ničomu vás nezaväzuje. Prijme ho prevádzkovateľ portálu EB-EU s. r. o. Prihlásenie netreba.
              </p>
            </div>

            @if (targetedSpecialist()) {
              <div class="mt-3 flex items-center justify-between rounded-lg bg-[#FBF9F5] px-3 py-2 text-xs">
                <span class="font-medium text-[#0F1D36]">{{ targetedSpecialist()!.city }} · {{ targetedSpecialist()!.categoryLabel }}</span>
                <button
                  type="button"
                  (click)="clearTargetedSpecialist()"
                  class="text-slate-500 underline hover:text-[#0F1D36]"
                >
                  Zrušiť výber odborníka
                </button>
              </div>
            }

            <form [formGroup]="matchingForm" (ngSubmit)="submitMatching()" class="mt-4 space-y-3.5">
              @if (!targetedSpecialist()) {
                <div>
                  <label for="match-category" class="block text-xs font-semibold text-slate-700">
                    Koho hľadáte
                  </label>
                  <select
                    id="match-category"
                    formControlName="category"
                    class="mt-1 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                  >
                    @for (cat of categories; track cat.id) {
                      <option [value]="cat.id">{{ cat.label }}</option>
                    }
                  </select>
                </div>
              }

              <div>
                <label for="match-region" class="block text-xs font-semibold text-slate-700">
                  Kraj riešenia prípadu
                </label>
                <select
                  id="match-region"
                  formControlName="region"
                  class="mt-1 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                >
                  @for (reg of regions; track reg) {
                    <option [value]="reg">{{ reg }}</option>
                  }
                </select>
              </div>

              <div>
                <label for="match-urgency" class="block text-xs font-semibold text-slate-700">
                  Typ situácie a naliehavosť
                </label>
                <select
                  id="match-urgency"
                  formControlName="urgency"
                  class="mt-1 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-xs font-medium text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                >
                  <option value="urgent_48h">Potrebujem urýchlene preveriť lehotu na opravný prostriedok</option>
                  <option value="criminal_defense">Možné trestné konanie (§ 289 TZ — individuálne posúdenie)</option>
                  <option value="standard">Žiadosť po 1/2 zákazu, psychotesty alebo lekársky posudok</option>
                </select>
              </div>

              <div>
                <label for="match-name" class="block text-xs font-semibold text-slate-700">
                  Vaše meno a priezvisko *
                </label>
                <input
                  id="match-name"
                  type="text"
                  formControlName="clientName"
                  maxlength="120"
                  placeholder="napr. Peter Kováč"
                  class="mt-1 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label for="match-phone" class="block text-xs font-semibold text-slate-700">
                    Telefón *
                  </label>
                  <input
                    id="match-phone"
                    type="text"
                    formControlName="clientPhone"
                    maxlength="40"
                    placeholder="+421 90X XXX XXX"
                    class="mt-1 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                  />
                </div>
                <div>
                  <label for="match-email" class="block text-xs font-semibold text-slate-700">
                    E-mail *
                  </label>
                  <input
                    id="match-email"
                    type="email"
                    formControlName="clientEmail"
                    maxlength="160"
                    placeholder="meno@email.sk"
                    class="mt-1 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label for="match-msg" class="block text-xs font-semibold text-slate-700">
                  Stručný popis vášho prípadu *
                </label>
                <textarea
                  id="match-msg"
                  rows="3"
                  formControlName="message"
                  [attr.maxlength]="messageMax"
                  placeholder="Kedy a prečo vám preukaz zadržali a s čím potrebujete pomôcť"
                  class="mt-1 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                ></textarea>
              </div>

              <label class="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] p-3 text-xs text-slate-700">
                <input id="match-consent" type="checkbox" formControlName="consent" class="mt-0.5 rounded accent-[#B45309]" />
                <span>{{ consentText }} *</span>
              </label>
              <!-- Skryté pole proti robotom -->
              <input type="text" formControlName="trap" name="web_stranka" tabindex="-1" autocomplete="off" aria-hidden="true" class="hidden" />

              @if (formError()) {
                <div role="alert" class="rounded-lg border border-[#991B1B]/30 bg-red-50 px-3 py-2 text-xs text-[#991B1B]">
                  {{ formError() }}
                </div>
              }

              @if (lastSubmitted(); as inquiry) {
                <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3 text-xs">
                  <div class="mb-1 font-medium text-[#0F1D36]">{{ inquiry.specialistName }}</div>
                  <app-delivery-status [record]="inquiry" />
                </div>
              }

              <button
                type="submit"
                class="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#92400E]"
              >
                <mat-icon class="text-[18px]">handshake</mat-icon>
                <span>Odoslať bezplatný dopyt</span>
              </button>
            </form>
          </div>
        </div>
      </div>

      <!-- Partner plans: separate from the free service for drivers -->
      <section id="pre-odbornikov" aria-labelledby="partner-heading" class="mt-14 scroll-mt-24 border-t border-[#E5E0D5] pt-10">
        <div class="text-xs font-semibold text-[#B45309]">Táto časť nie je pre vodičov</div>
        <h2 id="partner-heading" class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36] sm:text-3xl">
          Pre odborníkov a firmy
        </h2>
        <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Ste advokát, dopravný psychológ, posudkový lekár alebo autoškola? Predstavte svoju prax vodičom vo vašom kraji. Platíte len za prezentáciu profilu, nikdy nie za získaného klienta.
        </p>

        <div class="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          @for (plan of partnerPlans; track plan.name) {
            <div class="flex flex-col rounded-xl border border-[#E5E0D5] bg-white p-6">
              <h3 class="text-base font-semibold text-[#0F1D36]">{{ plan.name }}</h3>
              <div class="mt-2 text-[#0F1D36]">
                <span class="font-mono-tabular text-3xl font-bold">{{ plan.priceEur }} €</span>
                <span class="text-xs text-slate-500"> / mesiac</span>
              </div>
              <ul class="mt-4 space-y-2 text-xs leading-relaxed text-slate-700">
                @for (feature of plan.features; track feature) {
                  <li class="flex items-start gap-2">
                    <mat-icon class="shrink-0 text-[16px] text-[#166534]">check</mat-icon>
                    <span>{{ feature }}</span>
                  </li>
                }
              </ul>
            </div>
          }
        </div>

        <div class="mt-5 space-y-2 rounded-xl border border-[#E5E0D5] bg-[#FBF9F5] p-5 text-xs leading-relaxed text-slate-600">
          <p>
            <strong class="text-[#0F1D36]">Pevná cena bez provízií.</strong> Predplatné je za technicko-marketingovú prezentáciu. Nezávisí od počtu získaných klientov ani od odmeny odborníka a počet dopytov nezaručujeme. EB-EU s. r. o. nie je platiteľom DPH, ceny sú konečné. Platí sa mesačne na faktúru bankovým prevodom.
          </p>
          <p>
            <strong class="text-[#0F1D36]">Overenie a označenie.</strong> Odznak znamená, že sme skontrolovali zápis v príslušnom registri; nie je hodnotením kvality. Platené umiestnenie označujeme ako „Sponzorovaný profil“ a platený článok ako „Platená spolupráca“.
          </p>
        </div>

        <a
          href="mailto:support@vorkei.com?subject=Z%C3%A1pis%20do%20katal%C3%B3gu%20odborn%C3%ADkov"
          class="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0F1D36] px-5 py-3 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D]"
        >
          <mat-icon class="text-[18px]">mail</mat-icon>
          <span>Napísať na support&#64;vorkei.com</span>
        </a>
      </section>
    </div>
  `,
})
export class SpecialistsPage {
  readonly caseState = inject(CaseState);
  private readonly route = inject(ActivatedRoute);
  readonly regions = SLOVAK_REGIONS;
  readonly allSpecialists = SPECIALISTS_CATALOG;
  readonly hasSpecialists = SPECIALISTS_CATALOG.length > 0;
  readonly partnerPlans = PARTNER_PLANS;
  readonly categories = (
    Object.entries(SPECIALIST_CATEGORY_LABELS) as [SpecialistCategory, string][]
  ).map(([id, label]) => ({ id, label }));

  readonly selectedCategory = signal<'all' | SpecialistCategory>('all');
  readonly selectedRegion = signal<'all' | SlovakRegion>('all');
  readonly searchQuery = signal<string>('');
  readonly onlyLowIncomeFriendly = signal<boolean>(false);

  readonly targetedSpecialist = signal<SpecialistProfile | null>(null);
  readonly formError = signal<string | null>(null);
  readonly lastSubmitted = signal<PartnerInquiry | null>(null);
  readonly consentText = INQUIRY_CONSENT_TEXT;
  readonly messageMax = INQUIRY_MESSAGE_MAX;

  constructor() {
    const param = this.route.snapshot.queryParamMap.get('kategoria');
    if (
      param === 'advokat' ||
      param === 'psycholog' ||
      param === 'lekar' ||
      param === 'autoskola'
    ) {
      this.selectedCategory.set(param);
      this.matchingForm.patchValue({ category: param });
    }
  }

  readonly filteredSpecialists = computed(() => {
    const cat = this.selectedCategory();
    const reg = this.selectedRegion();
    const q = this.searchQuery().trim().toLowerCase();
    const lowInc = this.onlyLowIncomeFriendly();

    return sortSpecialistsByPlan(this.allSpecialists).filter((sp) => {
      if (cat !== 'all' && sp.category !== cat) {
        return false;
      }
      if (reg !== 'all' && sp.region !== reg) {
        return false;
      }
      if (lowInc && !sp.lowIncomeFriendly) {
        return false;
      }
      if (q) {
        const hay = `${sp.name} ${sp.city} ${sp.specialization} ${sp.region}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  });

  readonly matchingForm = new FormGroup({
    category: new FormControl<SpecialistCategory>('advokat', { nonNullable: true }),
    region: new FormControl<SlovakRegion>(this.caseState.activeInput().region, {
      nonNullable: true,
    }),
    urgency: new FormControl<'standard' | 'urgent_48h' | 'criminal_defense'>(
      this.caseState.lastResult().classification === 'trestny_cin'
        ? 'criminal_defense'
        : 'urgent_48h',
      { nonNullable: true }
    ),
    clientName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    clientPhone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    clientEmail: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(EMAIL_PATTERN)],
    }),
    message: new FormControl(
      this.caseState.confirmedCaseSummary()
        ? `Potrebujem odborné posúdenie prípadu: ${this.caseState.confirmedCaseSummary()}.`
        : '',
      { nonNullable: true, validators: [Validators.required] }
    ),
    consent: new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] }),
    trap: new FormControl('', { nonNullable: true }),
  });

  setCategory(cat: 'all' | SpecialistCategory): void {
    this.selectedCategory.set(cat);
  }

  onRegionChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value as 'all' | SlovakRegion;
    this.selectedRegion.set(val);
  }

  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchQuery.set(val);
  }

  toggleLowIncomeFilter(): void {
    this.onlyLowIncomeFriendly.update((v) => !v);
  }

  resetFilters(): void {
    this.selectedCategory.set('all');
    this.selectedRegion.set('all');
    this.searchQuery.set('');
    this.onlyLowIncomeFriendly.set(false);
  }

  selectSpecialistForInquiry(sp: SpecialistProfile): void {
    this.targetedSpecialist.set(sp);
    this.matchingForm.patchValue({
      region: sp.region,
      message: `Mám záujem o službu: ${sp.name} (${sp.categoryLabel}). ${this.caseState.confirmedCaseSummary()}`.trim(),
    });
    this.lastSubmitted.set(null);
  }

  clearTargetedSpecialist(): void {
    this.targetedSpecialist.set(null);
  }

  submitMatching(): void {
    if (this.matchingForm.invalid) {
      const { consent, ...fields } = this.matchingForm.controls;
      this.formError.set(
        Object.values(fields).some((control) => control.invalid)
          ? 'Prosím vyplňte vaše meno, platný e-mail, telefón a stručný popis situácie.'
          : consent.invalid
            ? 'Bez súhlasu s odovzdaním údajov vám odborníka nevieme nájsť. Zaškrtnite prosím súhlas.'
            : null
      );
      return;
    }
    this.formError.set(null);
    const raw = this.matchingForm.getRawValue();
    const target = this.targetedSpecialist();

    const created = this.caseState.submitPartnerInquiry({
      specialistId: target?.id,
      specialistName: target?.name ?? `${SPECIALIST_CATEGORY_LABELS[raw.category]} – ${raw.region}`,
      category: target?.category ?? raw.category,
      region: raw.region,
      caseClassification: this.caseState.confirmedCaseSummary() || 'Bez výpočtu z kalkulačky',
      urgency: raw.urgency,
      clientName: raw.clientName,
      clientPhone: raw.clientPhone,
      clientEmail: raw.clientEmail,
      message: raw.message,
    }, raw.trap);

    this.lastSubmitted.set(created);
    this.matchingForm.patchValue({
      clientName: '',
      clientPhone: '',
      clientEmail: '',
      consent: false,
    });
  }
}
