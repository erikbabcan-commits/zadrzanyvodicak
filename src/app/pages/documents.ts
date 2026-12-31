import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import { INQUIRY_CONSENT_TEXT } from '../core/submission-mail';
import {
  LAWYER_REVIEW_INDICATIVE_PRICE_EUR,
  DOCUMENT_TEMPLATES,
  DocumentTemplateId,
  DocumentTemplateMeta,
  SavedDocument,
} from '../core/legal-data';

@Component({
  selector: 'app-documents',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
      <!-- Page Header (Hidden in print) -->
      <div class="no-print border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span class="font-semibold text-[#B45309]">Všeobecné vzory (9 – 19 €)</span>
          <span aria-hidden="true">·</span>
          <span>Okamžitý živý náhľad a export do PDF</span>
          <span aria-hidden="true">·</span>
          <span>Kontrola advokátom je samostatná služba</span>
        </div>
        <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
          Generátor žiadostí a odvolaní pre dopravný inšpektorát a súd
        </h1>
        <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Vyberte vzor podania, doplňte údaje z potvrdenia o zadržaní alebo rozhodnutia a uložte si dokument do PDF. Dostanete všeobecný vzor, nie právnu radu. EB-EU s. r. o. nie je advokátska kancelária.
        </p>

        <div class="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-4 text-xs leading-relaxed text-slate-700">
            <h2 class="text-sm font-semibold text-[#0F1D36]">Všeobecný vzor · 9 – 19 €</h2>
            <p class="mt-1">Vzor doplníte vlastnými údajmi a podáte sami. Poskytuje a účtuje ho EB-EU s. r. o. Prevádzkovateľ nie je platiteľom DPH, cena je konečná.</p>
          </div>
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-4 text-xs leading-relaxed text-slate-700">
            <h2 class="text-sm font-semibold text-[#0F1D36]">Kontrola nezávislým advokátom · orientačne {{ lawyerReviewPriceEur }} €</h2>
            <p class="mt-1">Samostatná právna služba na základe vašej dohody s advokátom. Cenu určuje a účtuje advokát a platíte ju priamo jemu, nie portálu.</p>
          </div>
        </div>

        <!-- Segmented Template Selector Buttons -->
        <div class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          @for (tpl of templates; track tpl.id) {
            <button
              type="button"
              (click)="selectTemplate(tpl.id)"
              [class]="
                selectedTemplateId() === tpl.id
                  ? 'flex flex-col justify-between rounded-xl border-2 border-[#0F1D36] bg-white p-4 text-left shadow-xs'
                  : 'flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white/80 p-4 text-left transition-colors hover:border-[#0F1D36]/50'
              "
            >
              <div>
                <div class="flex items-center justify-between text-xs">
                  <span class="font-mono-tabular font-semibold text-[#B45309]">{{ tpl.priceEur }} €</span>
                  <span class="text-[11px] text-slate-500">
                    {{ tpl.requiresLawyerWarning ? 'Odporúčaná kontrola' : 'Administratívny vzor' }}
                  </span>
                </div>
                <div class="mt-1.5 text-sm font-semibold text-[#0F1D36] leading-snug">
                  {{ tpl.title }}
                </div>
              </div>
              <div class="mt-3 pt-2 border-t border-[#E5E0D5] text-[11px] text-slate-500">
                {{ tpl.legalBasis }}
              </div>
            </button>
          }
        </div>
      </div>

      <!-- Critical Legal Boundary Banner for Appeals / Criminal Threshold -->
      @if (activeTemplate().requiresLawyerWarning || caseState.lastResult().requiresLawyerReview) {
        <div class="no-print mt-6 rounded-xl border border-[#E5E0D5] bg-white p-5 shadow-xs">
          <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div class="flex items-start gap-3">
              <mat-icon class="mt-0.5 text-[#B45309] shrink-0">gavel</mat-icon>
              <div>
                <div class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  Dôležité rozlíšenie: Všeobecný vzor vs. individuálne právne poradenstvo
                </div>
                <p class="mt-1 text-xs leading-relaxed text-slate-700">
                  Zvolené podanie (<strong>{{ activeTemplate().title }}</strong>) zasahuje do procesnej obrany alebo správneho/trestného uváženia. Automatický generátor vytvára všeobecnú formálnu kostru podania ({{ activeTemplate().priceEur }} €), ktorá nenahrádza individuálnu obhajobu a nezaručuje vrátenie vodičského preukazu. Pred podaním odporúčame poradiť sa s advokátom.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-3 shrink-0">
              <label class="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#0F1D36]">
                <input
                  type="checkbox"
                  [checked]="includeLawyerReview()"
                  (change)="toggleLawyerReview()"
                  class="rounded accent-[#B45309]"
                />
                <span>Mám záujem o kontrolu nezávislým advokátom</span>
              </label>
            </div>
          </div>
        </div>
      }

      <!-- Main Split Workspace: Left Form (no-print) + Right Live Paper Sheet (print-only-sheet) -->
      <div class="mt-6 sm:mt-8 grid grid-cols-1 items-start gap-6 sm:gap-8 lg:grid-cols-12">
        <!-- Left 5 Cols: Form -->
        <form
          [formGroup]="docForm"
          (ngSubmit)="saveDocumentToCase()"
          class="no-print rounded-xl border border-[#E5E0D5] bg-white p-4 sm:p-6 shadow-sm lg:col-span-5"
        >
          <div class="border-b border-[#E5E0D5] pb-4">
            <div>
              <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Údaje do dokumentu
              </h2>
              <p class="text-xs text-slate-500">Náhľad napravo sa aktualizuje pri písaní</p>
            </div>
          </div>

          <div class="mt-5 space-y-4">
            <div>
              <label for="full-name" class="block text-xs font-semibold text-slate-700">
                Meno, priezvisko a titul žiadateľa *
              </label>
              <input
                id="full-name"
                type="text"
                formControlName="fullName"
                (input)="syncFormSignal()"
                placeholder="napr. Ing. Jozef Novák"
                class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label for="birth-date" class="block text-xs font-semibold text-slate-700">
                  Dátum narodenia *
                </label>
                <input
                  id="birth-date"
                  type="text"
                  formControlName="birthDate"
                  (input)="syncFormSignal()"
                  placeholder="14.05.1986"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>
              <div>
                <label for="license-number" class="block text-xs font-semibold text-slate-700">
                  Číslo vodičského preukazu
                </label>
                <input
                  id="license-number"
                  type="text"
                  formControlName="licenseNumber"
                  (input)="syncFormSignal()"
                  placeholder="EA 482910"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label for="address" class="block text-xs font-semibold text-slate-700">
                Adresa trvalého pobytu *
              </label>
              <input
                id="address"
                type="text"
                formControlName="address"
                (input)="syncFormSignal()"
                placeholder="Bajkalská 24, 821 08 Bratislava"
                class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label for="phone" class="block text-xs font-semibold text-slate-700">
                  Telefón
                </label>
                <input
                  id="phone"
                  type="text"
                  formControlName="phone"
                  (input)="syncFormSignal()"
                  placeholder="+421 905 123 456"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>
              <div>
                <label for="email" class="block text-xs font-semibold text-slate-700">
                  E-mail
                </label>
                <input
                  id="email"
                  type="email"
                  formControlName="email"
                  (input)="syncFormSignal()"
                  placeholder="jozef.novak@example.sk"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>
            </div>

            <div class="border-t border-[#E5E0D5] pt-4">
              <label for="authority-name" class="block text-xs font-semibold text-slate-700">
                Príslušný orgán (Dopravný inšpektorát / Súd) *
              </label>
              <input
                id="authority-name"
                type="text"
                formControlName="authorityName"
                (input)="syncFormSignal()"
                class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              />
            </div>

            <div>
              <label for="authority-address" class="block text-xs font-semibold text-slate-700">
                Adresa úradu
              </label>
              <input
                id="authority-address"
                type="text"
                formControlName="authorityAddress"
                (input)="syncFormSignal()"
                class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              />
            </div>

            <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label for="case-number" class="block text-xs font-semibold text-slate-700">
                  Číslo konania / potvrdenia *
                </label>
                <input
                  id="case-number"
                  type="text"
                  formControlName="caseNumber"
                  (input)="syncFormSignal()"
                  placeholder="ORPZ-BA-ODI1-2026/004812"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>
              <div>
                <label for="retention-date" class="block text-xs font-semibold text-slate-700">
                  Dátum zadržania / rozhodnutia
                </label>
                <input
                  id="retention-date"
                  type="date"
                  formControlName="retentionDate"
                  (change)="syncFormSignal()"
                  class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 font-mono-tabular text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label for="custom-args" class="block text-xs font-semibold text-slate-700">
                Odôvodnenie a osobitné okolnosti vášho prípadu *
              </label>
              <textarea
                id="custom-args"
                rows="4"
                formControlName="customArguments"
                (input)="syncFormSignal()"
                class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-xs leading-relaxed text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              ></textarea>
            </div>

            <div>
              <label for="place-date" class="block text-xs font-semibold text-slate-700">
                Miesto a dátum podpisu
              </label>
              <input
                id="place-date"
                type="text"
                formControlName="placeAndDate"
                (input)="syncFormSignal()"
                class="mt-1 w-full rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-sm text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
              />
            </div>

            <section class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-4" aria-labelledby="submission-check">
              <h3 id="submission-check" class="text-base font-semibold text-[#0F1D36]">Kontrola podania</h3>
              <p class="mt-1 text-sm text-slate-700">Formálna kontrola nenahrádza právne posúdenie. Overte všetky tvrdenia, prílohy aj lehoty podľa svojho prípadu.</p>
              @if (validationIssues().length) {
                <ul class="mt-3 list-disc pl-5 text-sm text-[#991B1B]">
                  @for (issue of validationIssues(); track issue.id) { <li><button type="button" (click)="focusIssue(issue.id)" class="text-left underline">{{ issue.message }}</button></li> }
                </ul>
              } @else { <p class="mt-3 text-sm text-[#166534]">Povinné údaje sú vyplnené.</p> }
              <p class="mt-3 text-sm font-semibold text-[#0F1D36]">Odporúčané prílohy na overenie:</p>
              <ul class="mt-1 list-disc pl-5 text-sm text-slate-700">@for (att of activeTemplate().attachmentsRequired; track att) { <li>{{ att }}</li> }</ul>
              <label class="mt-3 flex items-start gap-2 text-sm text-slate-700"><input id="truth-review" type="checkbox" [checked]="reviewedTruth()" (change)="reviewedTruth.set(!reviewedTruth())" /> <span>Skontroloval(a) som pravdivosť textu a prílohy podľa svojho prípadu.</span></label>
              @if (validationAttempted() && !reviewedTruth()) { <p role="alert" class="mt-2 text-sm text-[#991B1B]">Pred exportom alebo odoslaním potvrďte kontrolu textu.</p> }
            </section>

            <!-- Summary Price & Actions -->
            <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3.5">
              <div class="flex items-center justify-between text-xs">
                <span class="text-slate-600">Zvolený dokument ({{ activeTemplate().categoryLabel }})</span>
                <span class="font-mono-tabular font-semibold text-[#0F1D36]">{{ activeTemplate().priceEur }} €</span>
              </div>
              @if (includeLawyerReview()) {
                <div class="mt-1 flex items-center justify-between text-xs text-[#B45309]">
                  <span>Kontrola advokátom: orientačne {{ lawyerReviewPriceEur }} €, platíte priamo advokátovi. Nie je v sume nižšie.</span>
                </div>
              }
              <div class="mt-2 flex items-center justify-between border-t border-[#E5E0D5] pt-2 text-sm font-semibold text-[#0F1D36]">
                <span>Spolu pre EB-EU s. r. o.</span>
                <span class="font-mono-tabular">{{ totalPriceEur() }} €</span>
              </div>
              <p class="mt-2 text-xs text-slate-600">Online platba zatiaľ nie je zapnutá. Za uloženie, tlač ani kopírovanie tu teraz nič neplatíte.</p>
            </div>

            <div class="flex flex-col gap-2.5 pt-2">
              <button
                type="submit"
                class="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#92400E]"
              >
                <mat-icon class="text-[20px]">save</mat-icon>
                <span>Uložiť skontrolované podanie</span>
              </button>
              <button type="button" (click)="saveDraft()" class="rounded-lg border border-[#0F1D36] px-4 py-2.5 text-sm font-semibold text-[#0F1D36]">Uložiť neúplný koncept bez odoslania</button>
              @if (includeLawyerReview()) {
                <label class="flex items-start gap-2 text-sm text-slate-700"><input id="lawyer-consent" type="checkbox" [checked]="lawyerConsent()" (change)="lawyerConsent.set(!lawyerConsent())" class="mt-1" /> <span>{{ consentText }}</span></label>
                <button type="button" (click)="requestReview()" class="rounded-lg border border-[#B45309] px-4 py-2.5 text-sm font-semibold text-[#B45309]">Uložiť a poslať bezplatný dopyt na advokáta</button>
              }

              <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  (click)="printToPdf()"
                  class="flex items-center justify-center gap-1.5 rounded-lg border border-[#0F1D36] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F1D36] transition-colors hover:bg-stone-100"
                >
                  <mat-icon class="text-[18px] shrink-0">picture_as_pdf</mat-icon>
                  <span>Tlačiť / Export PDF</span>
                </button>

                <button
                  type="button"
                  (click)="copyDocumentText()"
                  class="flex items-center justify-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100"
                >
                  <mat-icon class="text-[18px] shrink-0">content_copy</mat-icon>
                  <span>{{ copied() ? 'Skopírované' : 'Kopírovať text' }}</span>
                </button>
              </div>
            </div>
          </div>
        </form>

        <!-- Right 7 Cols: Official A4 Paper Sheet Preview -->
        <div class="lg:col-span-7 min-w-0">
          <div class="print-only-sheet rounded-xl border border-[#E5E0D5] bg-white p-5 shadow-sm sm:p-8 lg:p-12 break-words">
            <!-- Top Metadata Bar (No-print) -->
            <div class="no-print mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E0D5] pb-4 text-xs text-slate-500">
              <span>Živý náhľad úradného podania (formát A4)</span>
              <span class="font-mono-tabular">{{ activeTemplate().legalBasis }}</span>
            </div>

            <!-- Official Slovak Administrative Document Layout -->
            <div class="space-y-6 text-sm leading-relaxed text-slate-900">
              <!-- Sender & Recipient Header -->
              <div class="grid grid-cols-1 gap-6 border-b border-stone-200 pb-6 sm:grid-cols-2">
                <div>
                  <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Žiadateľ / Účastník konania:
                  </div>
                  <div class="mt-1 font-semibold">{{ formSignal().fullName || '[Meno a priezvisko]' }}</div>
                  <div>Nar.: {{ formSignal().birthDate || '[Dátum narodenia]' }}</div>
                  <div>Trvale bytom: {{ formSignal().address || '[Adresa trvalého pobytu]' }}</div>
                  <div>Číslo VP: {{ formSignal().licenseNumber || '[Číslo VP]' }}</div>
                  <div class="mt-1 text-xs text-slate-600">
                    Tel.: {{ formSignal().phone }} · E-mail: {{ formSignal().email }}
                  </div>
                </div>

                <div class="sm:text-right">
                  <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Adresát (Príslušný orgán):
                  </div>
                  <div class="mt-1 font-semibold">{{ formSignal().authorityName }}</div>
                  <div>{{ formSignal().authorityAddress }}</div>
                  <div class="mt-3 inline-block rounded bg-stone-100 px-2.5 py-1 font-mono-tabular text-xs font-semibold text-[#0F1D36]">
                    Spisová zn. / Č. p.: {{ formSignal().caseNumber }}
                  </div>
                </div>
              </div>

              <!-- Subject Line -->
              <div class="pt-2">
                <div class="text-xs font-semibold uppercase tracking-wider text-slate-500">Vec:</div>
                <h2 class="mt-1 font-serif-editorial text-xl font-bold text-[#0F1D36]">
                  {{ activeTemplate().title }}
                  <span class="block text-xs font-normal text-slate-600">
                    podľa {{ activeTemplate().legalBasis }}
                  </span>
                </h2>
              </div>

              <!-- Body Paragraphs -->
              <div class="space-y-4 text-sm leading-relaxed text-slate-800 whitespace-pre-line">
                {{ renderedDocumentBody() }}
              </div>

              <!-- Attachments List -->
              <div class="border-t border-stone-200 pt-4">
                <div class="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Prílohy k podaniu:
                </div>
                <ul class="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
                  @for (att of activeTemplate().attachmentsRequired; track att) {
                    <li>{{ att }}</li>
                  }
                </ul>
              </div>

              <!-- Place, Date & Signature Line -->
              <div class="mt-10 flex flex-col justify-between gap-8 border-t border-stone-200 pt-8 sm:flex-row sm:items-end">
                <div class="text-xs text-slate-700">
                  {{ formSignal().placeAndDate }}
                </div>
                <div class="w-full sm:w-56 border-t border-slate-400 pt-2 text-center text-xs text-slate-600">
                  vlastnoručný podpis žiadateľa
                  <div class="font-semibold text-slate-800">{{ formSignal().fullName }}</div>
                </div>
              </div>
            </div>

            <!-- Legal Disclaimer Footer inside preview (No-print) -->
            <div class="no-print mt-8 border-t border-[#E5E0D5] pt-4 text-[11px] text-slate-500">
              Tento výstup predstavuje {{ activeTemplate().categoryLabel.toLowerCase() }} vygenerovaný na základe vami zadaných údajov na webe zadrzanyvodicak.vorkei.com. Pred podaním skontrolujte spisovú značku a priložte všetky povinné prílohy.
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class DocumentsPage {
  readonly caseState = inject(CaseState);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly templates = DOCUMENT_TEMPLATES;
  readonly selectedTemplateId = signal<DocumentTemplateId>(
    this.caseState.preselectedTemplateId()
  );
  readonly lawyerReviewPriceEur = LAWYER_REVIEW_INDICATIVE_PRICE_EUR;
  readonly includeLawyerReview = signal<boolean>(false);
  readonly lawyerConsent = signal<boolean>(false);
  readonly consentText = INQUIRY_CONSENT_TEXT;
  readonly copied = signal<boolean>(false);
  readonly reviewedTruth = signal(false);
  readonly validationAttempted = signal(false);
  private editing: SavedDocument | null = null;

  readonly activeTemplate = computed<DocumentTemplateMeta>(() => {
    const found = this.templates.find((t) => t.id === this.selectedTemplateId());
    return found ?? this.templates[0];
  });

  /** Suma pre EB-EU s. r. o. Odmena advokáta sa sem nikdy nepripočítava. */
  readonly totalPriceEur = computed(() => this.activeTemplate().priceEur);

  readonly docForm = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    birthDate: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    address: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    phone: new FormControl('', { nonNullable: true }),
    email: new FormControl('', { nonNullable: true }),
    authorityName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    authorityAddress: new FormControl('', {
      nonNullable: true,
    }),
    caseNumber: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    retentionDate: new FormControl(this.caseState.hasConfirmedCalculation() ? this.caseState.activeInput().retentionDate : '', {
      nonNullable: true,
    }),
    licenseNumber: new FormControl('', { nonNullable: true }),
    reasonSummary: new FormControl(this.caseState.lastResult().classificationTitle, {
      nonNullable: true,
    }),
    customArguments: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    placeAndDate: new FormControl('', { nonNullable: true }),
  });

  readonly formSignal = signal(this.docForm.getRawValue());
  readonly validationIssues = computed(() => {
    const f = this.formSignal();
    const issues: { id: string; message: string }[] = [];
    const required = [
      ['full-name', f.fullName, 'Doplňte meno a priezvisko.'],
      ['address', f.address, 'Doplňte adresu trvalého pobytu.'],
      ['authority-name', f.authorityName, 'Doplňte príslušný orgán podľa rozhodnutia.'],
      ['case-number', f.caseNumber, 'Doplňte číslo konania alebo potvrdenia.'],
      ['custom-args', f.customArguments, 'Opíšte pravdivé okolnosti svojho prípadu.'],
    ];
    for (const [id, value, message] of required) if (!value.trim()) issues.push({ id, message });
    const match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(f.birthDate.trim());
    const date = match ? new Date(Date.UTC(Number(match[3]), Number(match[2]) - 1, Number(match[1]))) : null;
    if (!match || !date || date.getUTCFullYear() !== Number(match[3]) || date.getUTCMonth() !== Number(match[2]) - 1 || date.getUTCDate() !== Number(match[1])) {
      issues.unshift({ id: 'birth-date', message: 'Zadajte platný dátum narodenia vo formáte DD.MM.RRRR.' });
    }
    if (f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) issues.push({ id: 'email', message: 'Skontrolujte formát e-mailu.' });
    return issues;
  });

  constructor() {
    const editing = this.caseState.editingDocument();
    if (editing) {
      this.editing = editing;
      this.selectedTemplateId.set(editing.templateId);
      this.includeLawyerReview.set(false);
      this.docForm.patchValue(editing.formValues);
      this.syncFormSignal();
      this.caseState.editingDocument.set(null);
    }
  }

  readonly renderedDocumentBody = computed(() => {
    const f = this.formSignal();
    const tplId = this.selectedTemplateId();

    if (tplId === 'return_unpaid_fine_71') {
      return `Dňa ${f.retentionDate} mi bol hliadkou Policajného zboru pri cestnej kontrole zadržaný vodičský preukaz č. ${f.licenseNumber} podľa § 71 ods. 1 zákona č. 8/2009 Z. z. o cestnej premávke, o čom mi bolo vydané potvrdenie o zadržaní vodičského preukazu č. ${f.caseNumber}.

Okolnosti zadržania a úhrady pokuty uvádzam v odôvodnení nižšie.

${f.customArguments}

Vzhľadom na vyššie uvedené žiadam príslušný dopravný inšpektorát, aby posúdil vrátenie zadržaného vodičského preukazu podľa § 71 ods. 4 až 8 zákona č. 8/2009 Z. z. o cestnej premávke.`;
    }

    if (tplId === 'return_after_ban_70') {
      return `Podanie sa týka vodičského preukazu č. ${f.licenseNumber} a veci vedenej pod č. ${f.caseNumber}. Údaje o zadržaní preukazu, uloženom zákaze a príslušných rozhodnutiach uvádzam v odôvodnení.

Týmto žiadam o vrátenie zadržaného vodičského preukazu. Relevantné okolnosti a splnenie podmienok uvádzam nižšie.

${f.customArguments}

Žiadam o posúdenie mojej žiadosti.`;
    }

    if (tplId === 'waiver_half_ban_14') {
      return `Rozhodnutím sp. zn. ${f.caseNumber} mi bola uložená sankcia / trest zákazu činnosti viesť motorové vozidlá v súvislosti s konaním vedeným od dňa ${f.retentionDate}.

Okolnosti výkonu zákazu a dôvody žiadosti uvádzam v odôvodnení nižšie.

${f.customArguments}

Na základe uvedených skutočností žiadam príslušný orgán o posúdenie možnosti upustiť od výkonu zvyšku zákazu činnosti viesť motorové vozidlá.`;
    }

    // appeal_retention_decision_70
    return `Napádam rozhodnutie o zadržaní môjho vodičského preukazu č. ${f.licenseNumber}, vedené pod č. k. ${f.caseNumber}. Dátum vydania a doručenia rozhodnutia uveďte v odôvodnení podľa skutočnosti.

Proti predmetnému rozhodnutiu týmto podávam

O D V O L A N I E

v rozsahu a z dôvodov uvedených v odôvodnení nižšie.

Odôvodnenie odvolania:
${f.customArguments}

Navrhujem, aby odvolací orgán napadnuté rozhodnutie o zadržaní vodičského preukazu zrušil a nariadil bezodkladné vrátenie zadržaného vodičského preukazu žiadateľovi.`;
  });

  selectTemplate(id: DocumentTemplateId): void {
    this.selectedTemplateId.set(id);
    this.caseState.preselectedTemplateId.set(id);
    this.includeLawyerReview.set(false);
    this.reviewedTruth.set(false);
    this.syncFormSignal();
  }

  toggleLawyerReview(): void {
    this.includeLawyerReview.update((v) => !v);
    this.lawyerConsent.set(false);
  }

  syncFormSignal(): void {
    const values = this.docForm.getRawValue();
    if (JSON.stringify(values) !== JSON.stringify(this.formSignal())) this.reviewedTruth.set(false);
    this.formSignal.set(values);
  }

  fillSampleSlovakData(): void {
    this.docForm.patchValue({
      fullName: 'Vzorová Osoba',
      birthDate: '01.01.1990',
      address: 'Vzorová 1, 000 00 Mesto',
      phone: '+421 900 000 000',
      email: 'vzor@example.com',
      authorityName: `Okresné riaditeľstvo PZ — Okresný dopravný inšpektorát (${this.caseState.activeInput().region})`,
      caseNumber: 'VZOR/0000',
      licenseNumber: 'XX 000000',
      customArguments: this.getDefaultArgumentsForTemplate(this.selectedTemplateId()),
      placeAndDate: `V Trnave dňa ${new Date().toLocaleDateString('sk-SK')}`,
    });
    this.syncFormSignal();
    this.caseState.showNotification('Vzorové údaje boli doplnené do formulára.');
  }

  focusIssue(id: string): void {
    if (this.isBrowser) document.getElementById(id)?.focus();
  }

  private checkSubmission(): boolean {
    this.syncFormSignal();
    this.validationAttempted.set(true);
    const issue = this.validationIssues()[0];
    if (issue) { this.focusIssue(issue.id); return false; }
    if (!this.reviewedTruth()) { this.focusIssue('truth-review'); return false; }
    return true;
  }

  saveDocumentToCase(): void {
    if (this.checkSubmission()) this.saveDocument(false, false);
  }

  saveDraft(): void {
    this.syncFormSignal();
    this.validationAttempted.set(true);
    this.saveDocument(true, false);
  }

  requestReview(): void {
    if (!this.checkSubmission()) return;
    const phoneMissing = !this.formSignal().phone.trim();
    if (phoneMissing || !this.formSignal().email.trim()) {
      this.caseState.showNotification('Pre odoslanie dopytu doplňte telefón aj e-mail.');
      this.focusIssue(phoneMissing ? 'phone' : 'email');
      return;
    }
    if (!this.lawyerConsent()) {
      this.caseState.showNotification('Pre odoslanie dopytu potvrďte súhlas s odovzdaním údajov advokátovi.');
      this.focusIssue('lawyer-consent');
      return;
    }
    this.saveDocument(false, true);
  }

  private saveDocument(draft: boolean, requestReview: boolean): void {
    const tpl = this.activeTemplate();
    const saved: SavedDocument = {
      id: this.editing?.id ?? 'doc-' + Date.now(),
      templateId: tpl.id,
      title: draft ? `Koncept — ${tpl.title}` : tpl.title,
      priceEur: tpl.priceEur,
      requiresLawyerReview: tpl.requiresLawyerWarning,
      lawyerReviewRequested: requestReview || !!this.editing?.lawyerReviewRequested,
      createdAt: this.editing?.createdAt ?? new Date().toISOString(),
      formValues: this.formSignal(),
      renderedText: this.renderedDocumentBody(),
    };
    this.caseState.saveGeneratedDocument(saved);
    if (requestReview) {
      const region = this.caseState.activeInput().region;
      this.caseState.submitPartnerInquiry({
        specialistName: `Nezávislý advokát – ${region}`, category: 'advokat',
        region,
        caseClassification: `Kontrola podania: ${tpl.title}`, urgency: 'urgent_48h',
        clientName: this.formSignal().fullName, clientPhone: this.formSignal().phone,
        clientEmail: this.formSignal().email,
        message: `Mám záujem o kontrolu podania nezávislým advokátom (${tpl.title}, spis. zn. ${this.formSignal().caseNumber}).`,
      });
    }
    this.router.navigate(['/moj-pripad']);
  }

  printToPdf(): void {
    if (this.isBrowser && this.checkSubmission()) {
      window.print();
    }
  }

  copyDocumentText(): void {
    if (!this.isBrowser || !this.checkSubmission()) {
      return;
    }
    const f = this.formSignal();
    const fullText = `${f.fullName}, nar. ${f.birthDate}, ${f.address}\n\nAdresát:\n${f.authorityName}\n${f.authorityAddress}\nSpis. zn.: ${f.caseNumber}\n\nVec: ${this.activeTemplate().title}\n\n${this.renderedDocumentBody()}\n\n${f.placeAndDate}\nPodpis: ${f.fullName}`;
    navigator.clipboard?.writeText(fullText);
    this.copied.set(true);
    this.caseState.showNotification('Text podania bol skopírovaný do schránky.');
    window.setTimeout(() => this.copied.set(false), 2500);
  }

  private getDefaultArgumentsForTemplate(id: DocumentTemplateId): string {
    if (id === 'return_unpaid_fine_71') {
      return 'Uveďte skutočný dátum úhrady a priložte doklad o zaplatení. Pred podaním overte všetky údaje a podmienky vrátenia preukazu.';
    }
    if (id === 'return_after_ban_70') {
      return 'Uveďte skutočné okolnosti zadržania a rozhodnutia a iba tie prílohy, ktoré naozaj prikladáte.';
    }
    if (id === 'waiver_half_ban_14') {
      return 'Uveďte pravdivé okolnosti svojho prípadu, dôvody žiadosti a iba podklady, ktoré máte k dispozícii.';
    }
    return 'Uveďte iba skutočné okolnosti a konkrétne námietky podľa rozhodnutia. Dôvody odvolania odporúčame overiť s advokátom.';
  }
}
