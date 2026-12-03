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
import {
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
          <span class="font-semibold text-[#B45309]">Generátor podaní (9 – 19 €)</span>
          <span aria-hidden="true">·</span>
          <span>Okamžitý živý náhľad a export do PDF</span>
          <span aria-hidden="true">·</span>
          <span>Oddelenie všeobecných vzorov od právnej kontroly</span>
        </div>
        <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
          Generátor žiadostí a odvolaní pre dopravný inšpektorát a súd
        </h1>
        <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Vyberte vzor podania, doplňte údaje z potvrdenia o zadržaní alebo rozhodnutia a vytlačte si formálne spracovaný dokument do PDF. Pri odvolaniach a trestných veciach môžete jedným kliknutím pripojiť odbornú kontrolu dopravným advokátom.
        </p>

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
                  Zvolené podanie (<strong>{{ activeTemplate().title }}</strong>) zasahuje do procesnej obrany alebo správneho/trestného uváženia. Automatický generátor vytvára všeobecnú formálnu kostru podania ({{ activeTemplate().priceEur }} €), ktorá nenahrádza individuálnu obhajobu a nezaručuje vrátenie vodičského preukazu. Pred podaním odporúčame využiť odbornú kontrolu advokátom.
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
                <span>Pridať kontrolu advokátom (+35 €)</span>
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
          <div class="flex items-center justify-between border-b border-[#E5E0D5] pb-4">
            <div>
              <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Údaje do dokumentu
              </h2>
              <p class="text-xs text-slate-500">Náhľad napravo sa aktualizuje pri písaní</p>
            </div>
            <button
              type="button"
              (click)="fillSampleSlovakData()"
              class="text-xs font-semibold text-[#B45309] hover:text-[#92400E]"
            >
              Predvyplniť vzor
            </button>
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

            <!-- Summary Price & Actions -->
            <div class="rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3.5">
              <div class="flex items-center justify-between text-xs">
                <span class="text-slate-600">Zvolený dokument ({{ activeTemplate().categoryLabel }})</span>
                <span class="font-mono-tabular font-semibold text-[#0F1D36]">{{ activeTemplate().priceEur }} €</span>
              </div>
              @if (includeLawyerReview()) {
                <div class="mt-1 flex items-center justify-between text-xs text-[#B45309]">
                  <span>+ Individuálna kontrola partnerským advokátom</span>
                  <span class="font-mono-tabular font-semibold">35 €</span>
                </div>
              }
              <div class="mt-2 flex items-center justify-between border-t border-[#E5E0D5] pt-2 text-sm font-semibold text-[#0F1D36]">
                <span>Spolu</span>
                <span class="font-mono-tabular">{{ totalPriceEur() }} €</span>
              </div>
            </div>

            <div class="flex flex-col gap-2.5 pt-2">
              <button
                type="submit"
                class="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#92400E]"
              >
                <mat-icon class="text-[20px]">save</mat-icon>
                <span>
                  {{
                    includeLawyerReview()
                      ? 'Uložiť dokument a odoslať na kontrolu advokátovi'
                      : 'Uložiť dokument do Môj prípad'
                  }}
                </span>
              </button>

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
              Tento výstup predstavuje {{ activeTemplate().categoryLabel.toLowerCase() }} vygenerovaný na základe vami zadaných údajov na platforme zadrzanyvodicak.sk. Pred podaním skontrolujte spisovú značku a priložte všetky povinné prílohy.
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
  readonly includeLawyerReview = signal<boolean>(false);
  readonly copied = signal<boolean>(false);

  readonly activeTemplate = computed<DocumentTemplateMeta>(() => {
    const found = this.templates.find((t) => t.id === this.selectedTemplateId());
    return found ?? this.templates[0];
  });

  readonly totalPriceEur = computed(
    () => this.activeTemplate().priceEur + (this.includeLawyerReview() ? 35 : 0)
  );

  readonly docForm = new FormGroup({
    fullName: new FormControl('Ing. Jozef Novák', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    birthDate: new FormControl('14.05.1986', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    address: new FormControl('Bajkalská 24, 821 08 Bratislava', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    phone: new FormControl('+421 905 412 890', { nonNullable: true }),
    email: new FormControl('jozef.novak@example.sk', { nonNullable: true }),
    authorityName: new FormControl(
      `Okresné riaditeľstvo PZ — Okresný dopravný inšpektorát (${this.caseState.activeInput().region})`,
      { nonNullable: true, validators: [Validators.required] }
    ),
    authorityAddress: new FormControl('Oddelenie správneho konania, Slovenská republika', {
      nonNullable: true,
    }),
    caseNumber: new FormControl('ORPZ-ODI-2026/014820', {
      nonNullable: true,
      validators: [Validators.required],
    }),
    retentionDate: new FormControl(this.caseState.activeInput().retentionDate, {
      nonNullable: true,
    }),
    licenseNumber: new FormControl('EA 648912', { nonNullable: true }),
    reasonSummary: new FormControl(this.caseState.lastResult().classificationTitle, {
      nonNullable: true,
    }),
    customArguments: new FormControl(
      this.getDefaultArgumentsForTemplate(this.caseState.preselectedTemplateId()),
      { nonNullable: true, validators: [Validators.required] }
    ),
    placeAndDate: new FormControl(
      `V Bratislave dňa ${new Date().toLocaleDateString('sk-SK')}`,
      { nonNullable: true }
    ),
  });

  readonly formSignal = signal(this.docForm.getRawValue());

  constructor() {
    const editing = this.caseState.editingDocument();
    if (editing) {
      this.selectedTemplateId.set(editing.templateId);
      this.includeLawyerReview.set(editing.lawyerReviewRequested);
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

Vodičský preukaz mi bol zadržaný výlučne z dôvodu, že som pri prejednaní priestupku v blokovom konaní bol ochotný pokutu zaplatiť, avšak nemohol som tak urobiť priamo na mieste kontroly.

Týmto čestne oznamujem a dokladujem, že uloženú blokovú pokutu som v zákonnej 15-dňovej lehote riadne a v plnej výške uhradil.

${f.customArguments}

Vzhľadom na vyššie uvedené žiadam príslušný dopravný inšpektorát, aby mi v súlade s § 71 ods. 2 zákona č. 8/2009 Z. z. o cestnej premávke zadržaný vodičský preukaz bezodkladne vrátil.`;
    }

    if (tplId === 'return_after_ban_70') {
      return `Rozhodnutím / trestným rozkazom sp. zn. ${f.caseNumber} zo dňa ${f.retentionDate} mi bol zadržaný vodičský preukaz č. ${f.licenseNumber} a uložený zákaz činnosti viesť motorové vozidlá.

Týmto žiadam o vrátenie zadržaného vodičského preukazu podľa § 70 ods. 7 zákona č. 8/2009 Z. z. o cestnej premávke, nakoľko doba zákazu činnosti riadne uplynula (resp. bolo právoplatne rozhodnuté o upustení od výkonu zvyšku zákazu činnosti) a splnil som všetky zákonom stanovené podmienky na vrátenie vodičského oprávnenia.

${f.customArguments}

Súčasne predkladám požadované doklady o preskúmaní zdravotnej spôsobilosti, psychickej spôsobilosti a absolvovaní odborného poradenstva u dopravného psychológa. Na základe uvedených skutočností žiadam o vydanie vodičského preukazu.`;
    }

    if (tplId === 'waiver_half_ban_14') {
      return `Rozhodnutím sp. zn. ${f.caseNumber} mi bola uložená sankcia / trest zákazu činnosti viesť motorové vozidlá v súvislosti s konaním vedeným od dňa ${f.retentionDate}.

Ku dňu podania tejto žiadosti som už vykonal viac ako polovicu uloženej doby zákazu činnosti viesť motorové vozidlá. Počas celej doby výkonu zákazu činnosti som viedol riadny život, nedopustil som sa žiadneho priestupku ani iného protiprávneho konania a uloženú peňažnú sankciu som riadne uhradil.

${f.customArguments}

Na základe uvedených skutočností a v súlade s § 14 ods. 3 zákona č. 372/1990 Zb. o priestupkoch (resp. § 69 Trestného zákona) žiadam príslušný orgán, aby upustil od výkonu zvyšku zákazu činnosti viesť motorové vozidlá, nakoľko spôsob môjho života preukazuje, že ďalší výkon tejto sankcie už nie je potrebný.`;
    }

    // appeal_retention_decision_70
    return `Dňa ${f.retentionDate} bolo vydané rozhodnutie o zadržaní môjho vodičského preukazu č. ${f.licenseNumber} pod č. k. ${f.caseNumber} podľa § 70 zákona č. 8/2009 Z. z. o cestnej premávke.

Proti predmetnému rozhodnutiu týmto v zákonnej 15-dňovej lehote podávam

O D V O L A N I E

v celom jeho rozsahu, nakoľko mám za to, že v danom prípade nie sú splnené kumulatívne zákonné podmienky na zadržiavanie vodičského preukazu a správny orgán nedostatočne zistil skutočný stav veci.

Odôvodnenie odvolania:
${f.customArguments}

Navrhujem, aby odvolací orgán napadnuté rozhodnutie o zadržaní vodičského preukazu zrušil a nariadil bezodkladné vrátenie zadržaného vodičského preukazu žiadateľovi.`;
  });

  selectTemplate(id: DocumentTemplateId): void {
    this.selectedTemplateId.set(id);
    this.caseState.preselectedTemplateId.set(id);
    const tpl = this.templates.find((t) => t.id === id);
    if (tpl?.requiresLawyerWarning) {
      this.includeLawyerReview.set(true);
    }
    this.docForm.patchValue({
      customArguments: this.getDefaultArgumentsForTemplate(id),
    });
    this.syncFormSignal();
  }

  toggleLawyerReview(): void {
    this.includeLawyerReview.update((v) => !v);
  }

  syncFormSignal(): void {
    this.formSignal.set(this.docForm.getRawValue());
  }

  fillSampleSlovakData(): void {
    this.docForm.patchValue({
      fullName: 'Mgr. Lukáš Kováč',
      birthDate: '22.09.1991',
      address: 'Štefánikova 18, 917 01 Trnava',
      phone: '+421 911 240 618',
      email: 'lukas.kovac@example.sk',
      authorityName: `Okresné riaditeľstvo PZ — Okresný dopravný inšpektorát (${this.caseState.activeInput().region})`,
      caseNumber: 'ORPZ-TT-ODI-2026/009184',
      licenseNumber: 'TT 918273',
      customArguments: this.getDefaultArgumentsForTemplate(this.selectedTemplateId()),
      placeAndDate: `V Trnave dňa ${new Date().toLocaleDateString('sk-SK')}`,
    });
    this.syncFormSignal();
    this.caseState.showNotification('Vzorové údaje boli doplnené do formulára.');
  }

  saveDocumentToCase(): void {
    this.syncFormSignal();
    const tpl = this.activeTemplate();
    const saved: SavedDocument = {
      id: 'doc-' + Date.now(),
      templateId: tpl.id,
      title: tpl.title,
      priceEur: this.totalPriceEur(),
      requiresLawyerReview: tpl.requiresLawyerWarning,
      lawyerReviewRequested: this.includeLawyerReview(),
      createdAt: new Date().toISOString(),
      formValues: this.formSignal(),
      renderedText: this.renderedDocumentBody(),
    };
    this.caseState.saveGeneratedDocument(saved);

    if (this.includeLawyerReview()) {
      const matched = this.caseState.findMatchedLawyers(
        this.caseState.activeInput().region,
        true
      )[0];
      if (matched) {
        this.caseState.submitPartnerInquiry({
          specialistId: matched.id,
          specialistName: matched.name,
          category: 'advokat',
          region: this.caseState.activeInput().region,
          caseClassification: `Kontrola podania: ${tpl.title}`,
          urgency: 'urgent_48h',
          clientName: this.formSignal().fullName,
          clientPhone: this.formSignal().phone,
          clientEmail: this.formSignal().email,
          message: `Žiadam o odbornú advokátsku kontrolu vygenerovaného podania (${tpl.title}, spis. zn. ${this.formSignal().caseNumber}).`,
        });
      }
    }

    this.router.navigate(['/moj-pripad']);
  }

  printToPdf(): void {
    if (this.isBrowser) {
      window.print();
    }
  }

  copyDocumentText(): void {
    if (!this.isBrowser) {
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
      return 'Priloženým potvrdením o úhrade preukazujem, že bloková pokuta bola zaplatená v plnej výške do 15 dní od zadržania vodičského preukazu. Dôvody zadržania podľa § 71 ods. 1 zákona č. 8/2009 Z. z. týmto zanikli.';
    }
    if (id === 'return_after_ban_70') {
      return 'V prílohe predkladám lekársky posudok o zdravotnej spôsobilosti, doklad o psychickej spôsobilosti a potvrdenie o absolvovaní odborného poradenstva u akreditovaného dopravného psychológa.';
    }
    if (id === 'waiver_half_ban_14') {
      return 'Vodičské oprávnenie nevyhnutne potrebujem na každodenné dochádzanie do zamestnania a zabezpečenie starostlivosti o rodinu. Uložená sankcia splnila svoj výchovný účel, pokutu som uhradil v plnej výške a absolvoval som odborné poradenstvo.';
    }
    return 'Namietam, že v čase zadržania vodičského preukazu neboli jednoznačne preukázané dôvody podľa § 70 ods. 1 písm. a) zákona č. 8/2009 Z. z., pričom zadržanie vodičského preukazu je oprávnením, nie automatickou povinnosťou pri nepreukázanom úmysle.';
  }
}
