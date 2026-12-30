import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import { LAWYER_REVIEW_INDICATIVE_PRICE_EUR, SLOVAK_REGIONS, SlovakRegion } from '../core/legal-data';

@Component({
  selector: 'app-services',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
      <!-- Page Header -->
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span class="font-semibold text-[#B45309]">Organizačná asistencia (49 € a 99 €)</span>
          <span aria-hidden="true">·</span>
          <span>Príprava podkladov, prehľad krokov a lehôt</span>
          <span aria-hidden="true">·</span>
          <span>Bez právnych služieb</span>
        </div>
        <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
          Pomoc s vybavovaním po zadržaní vodičského preukazu
        </h1>
        <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Pomôžeme vám zorientovať sa v krokoch, pripraviť všeobecné vzory a usporiadať podklady. EB-EU s. r. o. nie je advokátska kancelária a neposkytuje právne služby.
        </p>
      </div>

      <!-- Editorial Services Banner -->
      <div class="mt-6 overflow-hidden rounded-2xl border border-[#E5E0D5] bg-[#0F1D36] relative shadow-xs">
        <img
          src="/banners/hero-services-banner.jpg"
          alt="Organizačná asistencia pre vodičov — zadrzanyvodicak.sk"
          width="1600"
          height="900"
          class="h-[180px] w-full object-cover sm:h-[220px] lg:h-[250px]"
        />
        <div class="absolute inset-0 bg-gradient-to-r from-[#0F1D36]/92 via-[#0F1D36]/60 to-transparent"></div>
        <div class="absolute inset-0 flex flex-col justify-end sm:justify-center p-5 sm:p-7 max-w-2xl">
          <div class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            <img src="/brand/logo-mark.svg" alt="" width="20" height="20" class="h-5 w-5 rounded-full" />
            <span>Asistencia zadrzanyvodicak.sk</span>
          </div>
          <p class="mt-1.5 font-serif-editorial text-lg sm:text-2xl font-semibold text-white">
            Prehľad krokov, vzory podaní a usporiadané podklady na jednom mieste.
          </p>
        </div>
      </div>

      <!-- Main Split Layout: Left 7 Cols Package Comparison + Right 5 Cols Order Form -->
      <div class="mt-6 sm:mt-8 grid grid-cols-1 items-start gap-6 sm:gap-8 lg:grid-cols-12">
        <!-- Left 7 Cols: Packages -->
        <div class="space-y-6 lg:col-span-7">
          <!-- Package 1: 49 EUR -->
          <div
            role="button"
            tabindex="0"
            (click)="selectPackage('basic_49')"
            (keydown.enter)="selectPackage('basic_49')"
            (keydown.space)="selectPackage('basic_49')"
            [class]="
              selectedPackageId() === 'basic_49'
                ? 'cursor-pointer rounded-xl border-2 border-[#0F1D36] bg-white p-6 shadow-sm'
                : 'cursor-pointer rounded-xl border border-[#E5E0D5] bg-white p-6 transition-colors hover:border-[#0F1D36]/50'
            "
          >
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-4">
              <div>
                <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  01. Prehľad krokov a vzory
                </div>
                <h2 class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
                  Balík Štandardný sprievodca
                </h2>
              </div>
              <div class="text-right">
                <div class="font-mono-tabular text-3xl font-bold text-[#0F1D36]">49 €</div>
                <div class="text-[11px] text-slate-500">jednorazový poplatok</div>
              </div>
            </div>

            <p class="mt-3 text-xs leading-relaxed text-slate-600">
              Pre vodičov, ktorí si podanie vybavia sami a potrebujú prehľad krokov a pripravené vzory, napríklad po zaplatení pokuty alebo uplynutí zákazu činnosti.
            </p>

            <ul class="mt-4 space-y-2 text-xs text-slate-700">
              <li class="flex items-start gap-2">
                <mat-icon class="text-[16px] text-[#166534] shrink-0">check_circle</mat-icon>
                <span>Prehľad krokov a lehôt zostavený z údajov, ktoré nám zadáte; záväzná je lehota vo vašom rozhodnutí</span>
              </li>
              <li class="flex items-start gap-2">
                <mat-icon class="text-[16px] text-[#166534] shrink-0">check_circle</mat-icon>
                <span>Všeobecné vzory žiadostí doplnené o vaše údaje a kontrola, či sú vyplnené všetky polia</span>
              </li>
              <li class="flex items-start gap-2">
                <mat-icon class="text-[16px] text-[#166534] shrink-0">check_circle</mat-icon>
                <span>Orientačný prehľad príloh a vyšetrení; konkrétne požiadavky určia lekár a príslušný orgán</span>
              </li>
              <li class="flex items-start gap-2">
                <mat-icon class="text-[16px] text-[#166534] shrink-0">check_circle</mat-icon>
                <span>Organizačná podpora telefonicky alebo e-mailom počas 30 dní</span>
              </li>
            </ul>
          </div>

          <!-- Package 2: 99 EUR -->
          <div
            role="button"
            tabindex="0"
            (click)="selectPackage('complete_99')"
            (keydown.enter)="selectPackage('complete_99')"
            (keydown.space)="selectPackage('complete_99')"
            [class]="
              selectedPackageId() === 'complete_99'
                ? 'cursor-pointer rounded-xl border-2 border-[#B45309] bg-white p-6 shadow-sm'
                : 'cursor-pointer rounded-xl border border-[#E5E0D5] bg-white p-6 transition-colors hover:border-[#B45309]/50'
            "
          >
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-4">
              <div>
                <div class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  02. Širšia pomoc s podkladmi
                </div>
                <h2 class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
                  Balík Kompletný servis
                </h2>
              </div>
              <div class="text-right">
                <div class="font-mono-tabular text-3xl font-bold text-[#B45309]">99 €</div>
                <div class="text-[11px] text-slate-500">jednorazový poplatok</div>
              </div>
            </div>

            <p class="mt-3 text-xs leading-relaxed text-slate-600">
              Pre vodičov, ktorí majú viac dokumentov alebo ich čakajú vyšetrenia a chcú pomôcť s ich usporiadaním a plánovaním.
            </p>

            <ul class="mt-4 space-y-2 text-xs text-slate-700">
              <li class="flex items-start gap-2">
                <mat-icon class="text-[16px] text-[#B45309] shrink-0">verified</mat-icon>
                <span><strong>Všetko z balíka Štandardný sprievodca (49 €)</strong></span>
              </li>
              <li class="flex items-start gap-2">
                <mat-icon class="text-[16px] text-[#B45309] shrink-0">verified</mat-icon>
                <span><strong>Usporiadanie podkladov</strong> do prehľadnej zložky s označenými prílohami</span>
              </li>
              <li class="flex items-start gap-2">
                <mat-icon class="text-[16px] text-[#B45309] shrink-0">verified</mat-icon>
                <span><strong>Plán vyšetrení</strong> podľa vášho rozhodnutia; termín si objednáte a zaplatíte priamo v ambulancii</span>
              </li>
              <li class="flex items-start gap-2">
                <mat-icon class="text-[16px] text-[#B45309] shrink-0">verified</mat-icon>
                <span>Kontrola úplnosti príloh podľa zoznamu pred podaním; nejde o právne posúdenie</span>
              </li>
            </ul>
          </div>

          <!-- Ethical & Legal Scope Clarification -->
          <div class="rounded-xl border border-[#E5E0D5] bg-[#FBF9F5] p-5 text-xs leading-relaxed text-slate-600">
            <p>
              <strong class="text-[#0F1D36]">Čo je v cene:</strong> 49 € alebo 99 € platíte spoločnosti EB-EU s. r. o. za všeobecné vzory a organizačno-technickú pomoc. EB-EU s. r. o. nie je platiteľom DPH, ceny sú konečné.
            </p>
            <p class="mt-2">
              <strong class="text-[#0F1D36]">Čo v cene nie je:</strong> právne poradenstvo, kontrola podania advokátom ani zastupovanie. Tie si dohodnete a zaplatíte priamo nezávislému advokátovi zapísanému v Slovenskej advokátskej komore. Správne poplatky, vyšetrenia a odborné poradenstvo hradíte priamo príslušným úradom a pracoviskám.
            </p>
            <p class="mt-2">Vrátenie vodičského preukazu ani výsledok konania nevieme zaručiť. Rozhoduje príslušný orgán alebo súd.</p>
          </div>
        </div>

        <!-- Right 5 Cols: Order & Case Sync Form -->
        <div class="lg:col-span-5">
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-6 shadow-sm">
            <div class="border-b border-[#E5E0D5] pb-4">
              <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Objednávka asistencie
              </div>
              <h2 class="mt-1 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Aktivovať {{ selectedPackageName() }}
              </h2>
            </div>

            <form [formGroup]="orderForm" (ngSubmit)="submitOrder()" class="mt-5 space-y-4">
              <!-- Package Selector Radio -->
              <div class="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  (click)="selectPackage('basic_49')"
                  [class]="
                    selectedPackageId() === 'basic_49'
                      ? 'rounded-lg border-2 border-[#0F1D36] bg-[#FBF9F5] p-3 text-left'
                      : 'rounded-lg border border-[#E5E0D5] bg-white p-3 text-left'
                  "
                >
                  <div class="text-xs font-semibold text-[#0F1D36]">Štandard</div>
                  <div class="font-mono-tabular text-base font-bold text-[#0F1D36]">49 €</div>
                </button>

                <button
                  type="button"
                  (click)="selectPackage('complete_99')"
                  [class]="
                    selectedPackageId() === 'complete_99'
                      ? 'rounded-lg border-2 border-[#B45309] bg-[#FBF9F5] p-3 text-left'
                      : 'rounded-lg border border-[#E5E0D5] bg-white p-3 text-left'
                  "
                >
                  <div class="text-xs font-semibold text-[#B45309]">Kompletný servis</div>
                  <div class="font-mono-tabular text-base font-bold text-[#0F1D36]">99 €</div>
                </button>
              </div>

                <label class="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    [checked]="interestedInLawyer()"
                    (change)="toggleLawyerInterest()"
                    class="mt-0.5 rounded accent-[#B45309]"
                  />
                  <span>
                    Mám záujem aj o kontrolu podania nezávislým advokátom. <strong class="text-[#0F1D36]">Nie je súčasťou objednávky:</strong> orientačne stojí {{ lawyerReviewPriceEur }} €, konečnú cenu určí advokát a platíte ju priamo jemu.
                  </span>
                </label>

              <div>
                <label for="ord-name" class="block text-xs font-semibold text-slate-700">
                  Meno a priezvisko *
                </label>
                <input
                  id="ord-name"
                  type="text"
                  formControlName="clientName"
                  placeholder="napr. Ing. Martin Bielik"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>

              <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label for="ord-phone" class="block text-xs font-semibold text-slate-700">
                    Telefón *
                  </label>
                  <input
                    id="ord-phone"
                    type="text"
                    formControlName="clientPhone"
                    placeholder="+421 90X XXX XXX"
                    class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                  />
                </div>
                <div>
                  <label for="ord-email" class="block text-xs font-semibold text-slate-700">
                    E-mail *
                  </label>
                  <input
                    id="ord-email"
                    type="email"
                    formControlName="clientEmail"
                    placeholder="meno@email.sk"
                    class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label for="ord-region" class="block text-xs font-semibold text-slate-700">
                  Kraj dopravného inšpektorátu
                </label>
                <select
                  id="ord-region"
                  formControlName="region"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                >
                  @for (reg of regions; track reg) {
                    <option [value]="reg">{{ reg }}</option>
                  }
                </select>
              </div>

              <div>
                <label for="ord-summary" class="block text-xs font-semibold text-slate-700">
                  Poznámka k vášmu prípadu
                </label>
                <textarea
                  id="ord-summary"
                  rows="3"
                  formControlName="caseSummary"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                ></textarea>
              </div>

              <!-- Price Summary -->
              <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3.5">
                <div class="flex items-center justify-between text-xs text-slate-600">
                  <span>{{ selectedPackageName() }}</span>
                  <span class="font-mono-tabular font-semibold text-[#0F1D36]">{{ basePriceEur() }} €</span>
                </div>
                <div class="mt-2 flex items-center justify-between border-t border-[#E5E0D5] pt-2 text-sm font-semibold text-[#0F1D36]">
                  <span>Spolu pre EB-EU s. r. o.</span>
                  <span class="font-mono-tabular text-base">{{ totalPriceEur() }} €</span>
                </div>
                <p class="mt-1 text-[11px] text-slate-500">Konečná cena. Prevádzkovateľ nie je platiteľom DPH.</p>
              </div>

              @if (errorMsg()) {
                <div class="rounded-lg border border-[#991B1B]/30 bg-red-50 px-3 py-2 text-xs text-[#991B1B]">
                  {{ errorMsg() }}
                </div>
              }

              @if (caseState.isCloudSynced()) {
                <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-[11px] text-[#166534]">
                  Prihlásený účet ({{ caseState.firebase.currentUser()?.email }}) — objednávka sa uloží do vášho účtu.
                </div>
              } @else {
                <div class="flex flex-col gap-2 rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3 text-[11px] text-slate-600">
                  <span>
                    Bez prihlásenia sa objednávka uloží iba v tomto zariadení a my ju nedostaneme. Ak ju chcete odoslať, prihláste sa cez Google.
                  </span>
                  <button
                    type="button"
                    (click)="signInForCloudOrder()"
                    [disabled]="caseState.firebase.authLoading()"
                    class="inline-flex w-fit items-center gap-1.5 rounded-md border border-[#0F1D36]/20 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0F1D36] transition-colors hover:bg-stone-100 disabled:opacity-60"
                  >
                    <mat-icon class="text-[14px]">login</mat-icon>
                    <span>Prihlásiť sa cez Google</span>
                  </button>
                </div>
              }

              <button
                type="submit"
                class="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#92400E]"
              >
                <mat-icon class="text-[20px]">verified_user</mat-icon>
                <span>{{ caseState.isCloudSynced() ? 'Záväzne zaevidovať do Môj prípad' : 'Uložiť objednávku v zariadení' }} ({{ totalPriceEur() }} €)</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ServicesPage {
  readonly caseState = inject(CaseState);
  private readonly router = inject(Router);
  readonly regions = SLOVAK_REGIONS;

  readonly selectedPackageId = signal<'basic_49' | 'complete_99'>('complete_99');
  readonly lawyerReviewPriceEur = LAWYER_REVIEW_INDICATIVE_PRICE_EUR;
  readonly interestedInLawyer = signal<boolean>(false);
  readonly errorMsg = signal<string | null>(null);

  readonly selectedPackageName = computed(() =>
    this.selectedPackageId() === 'complete_99'
      ? 'Balík Kompletný servis (99 €)'
      : 'Balík Štandardný sprievodca (49 €)'
  );

  readonly basePriceEur = computed(() =>
    this.selectedPackageId() === 'complete_99' ? 99 : 49
  );

  /** Suma pre EB-EU s. r. o. Odmena advokáta sa sem nikdy nepripočítava. */
  readonly totalPriceEur = computed(() => this.basePriceEur());

  readonly orderForm = new FormGroup({
    clientName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    clientPhone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    clientEmail: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    region: new FormControl<SlovakRegion>(this.caseState.activeInput().region, {
      nonNullable: true,
    }),
    caseSummary: new FormControl(
      `Kvalifikácia z kalkulačky: ${this.caseState.lastResult().classificationTitle} (dátum zadržania: ${this.caseState.activeInput().retentionDate}).`,
      { nonNullable: true }
    ),
  });

  selectPackage(pkg: 'basic_49' | 'complete_99'): void {
    this.selectedPackageId.set(pkg);
  }

  toggleLawyerInterest(): void {
    this.interestedInLawyer.update((v) => !v);
  }

  submitOrder(): void {
    if (this.orderForm.invalid) {
      this.errorMsg.set('Vyplňte prosím vaše meno, telefónne číslo a platný e-mail.');
      return;
    }
    this.errorMsg.set(null);
    const raw = this.orderForm.getRawValue();
    this.caseState.submitServiceOrder({
      packageId: this.selectedPackageId(),
      packageName: this.selectedPackageName(),
      basePriceEur: this.basePriceEur(),
      addLawyerAppealReview: this.interestedInLawyer(),
      totalPriceEur: this.totalPriceEur(),
      clientName: raw.clientName,
      clientPhone: raw.clientPhone,
      clientEmail: raw.clientEmail,
      region: raw.region,
      caseSummary: raw.caseSummary,
    });
    this.router.navigate(['/moj-pripad']);
  }

  async signInForCloudOrder(): Promise<void> {
    const user = await this.caseState.firebase.signInWithGoogle();
    if (user) {
      const current = this.orderForm.getRawValue();
      this.orderForm.patchValue({
        clientName: current.clientName || user.displayName || '',
        clientEmail: current.clientEmail || user.email || '',
      });
    }
  }
}
