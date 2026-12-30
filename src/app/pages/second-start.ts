import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import { SeoMeta } from '../core/seo-meta';
import {
  PREVENTION_QUIZ_QUESTIONS,
  SECOND_START_CHECKLIST,
  SPECIALISTS_CATALOG,
} from '../core/legal-data';

interface DownloadableBannerAsset {
  readonly id: string;
  readonly title: string;
  readonly format: string;
  readonly dimensions: string;
  readonly usage: string;
  readonly previewSrc: string;
  readonly downloadSrc: string;
  readonly fileName: string;
  readonly aspectClass: string;
}

const SOCIAL_BANNERS_GALLERY: readonly DownloadableBannerAsset[] = [
  {
    id: 'og-main',
    title: 'OpenGraph & Facebook / LinkedIn baner',
    format: 'PNG',
    dimensions: '1200 × 630 px',
    usage: 'Náhľad odkazu, Facebook, LinkedIn, Messenger a iMessage',
    previewSrc: '/banners/og-zadrzanyvodicak.png',
    downloadSrc: '/banners/og-zadrzanyvodicak.png',
    fileName: 'zadrzanyvodicak-og-1200x630.png',
    aspectClass: 'aspect-[1200/630]',
  },
  {
    id: 'druhy-start-campaign',
    title: 'Kampaňový baner Druhý štart za volantom',
    format: 'PNG',
    dimensions: '1200 × 630 px',
    usage: 'Autoškoly, dopravní psychológovia a preventívne články',
    previewSrc: '/banners/druhy-start-share.png',
    downloadSrc: '/banners/druhy-start-share.png',
    fileName: 'zadrzanyvodicak-druhy-start-1200x630.png',
    aspectClass: 'aspect-[1200/630]',
  },
  {
    id: 'social-square',
    title: 'Príspevok pre Instagram & Facebook',
    format: 'PNG',
    dimensions: '1080 × 1080 px',
    usage: 'Štvorcový príspevok do feedu s hlavnou výzvou portálu',
    previewSrc: '/banners/social-instagram-square.png',
    downloadSrc: '/banners/social-instagram-square.png',
    fileName: 'zadrzanyvodicak-instagram-1080x1080.png',
    aspectClass: 'aspect-square max-h-[260px] mx-auto',
  },
  {
    id: 'social-story',
    title: 'Instagram & TikTok Story',
    format: 'PNG',
    dimensions: '1080 × 1920 px',
    usage: 'Vertikálny celoobrazovkový vizuál do príbehov (9:16)',
    previewSrc: '/banners/social-story-vertical.png',
    downloadSrc: '/banners/social-story-vertical.png',
    fileName: 'zadrzanyvodicak-story-1080x1920.png',
    aspectClass: 'aspect-[9/16] max-h-[260px] mx-auto',
  },
  {
    id: 'hero-editorial',
    title: 'Redakčný širokouhlý vizuál (Web & Tlač)',
    format: 'JPG',
    dimensions: '1600 × 900 px',
    usage: 'Čistá fotografia bez textu pre blogy, prezentácie a tlač',
    previewSrc: '/banners/hero-services-banner.jpg',
    downloadSrc: '/banners/hero-services-banner.jpg',
    fileName: 'zadrzanyvodicak-editorial-1600x900.jpg',
    aspectClass: 'aspect-[16/9]',
  },
];

@Component({
  selector: 'app-second-start',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12 space-y-10 sm:space-y-12">
      <!-- Page Header -->
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span class="font-semibold text-[#166534]">Verejnoprospešný projekt</span>
          <span aria-hidden="true">·</span>
          <span>100 % bezplatný prístup bez registrácie</span>
          <span aria-hidden="true">·</span>
          <span>Prevencia a podpora nízkopríjmových vodičov</span>
        </div>
        <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
          Druhý štart za volantom — bezplatná prvá pomoc, prevencia a návrat
        </h1>
        <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Cieľom projektu Druhý štart za volantom je poskytnúť každému vodičovi zrozumiteľný návod po zadržaní vodičského preukazu, sprístupniť bezplatnú prvú orientáciu ľuďom s nízkym príjmom a posilniť prevenciu alkoholu a drog za volantom.
        </p>
      </div>

      <!-- Campaign Visual Banner for Druhý štart za volantom -->
      <section class="relative overflow-hidden rounded-2xl border border-[#E5E0D5] bg-[#0F1D36] shadow-sm">
        <img
          src="/banners/druhy-start-banner.jpg"
          alt="Kampaňový vizuál Druhý štart za volantom — zodpovedný návrat na slovenské cesty"
          width="1600"
          height="900"
          class="h-[220px] w-full object-cover sm:h-[280px] lg:h-[320px]"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-[#0F1D36]/92 via-[#0F1D36]/45 to-transparent"></div>
        <div class="absolute inset-x-0 bottom-0 flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-end sm:p-7">
          <div class="max-w-2xl">
            <div class="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              <img src="/brand/logo-mark.svg" alt="" width="22" height="22" class="h-5.5 w-5.5 rounded-full" />
              <span>Verejnoprospešná iniciatíva · Bez recidívy</span>
            </div>
            <h2 class="mt-1.5 font-serif-editorial text-xl font-semibold text-white sm:text-2xl">
              Druhý štart za volantom: bezpečný a informovaný návrat na cesty
            </h2>
          </div>
          <a
            href="#banery"
            class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20 whitespace-nowrap shrink-0"
          >
            <mat-icon class="text-[16px]">download</mat-icon>
            <span>Stiahnuť banery a logo</span>
          </a>
        </div>
      </section>

      <!-- Section 1: Interactive 5-Step Emergency Guide after Retention -->
      <section class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div class="lg:col-span-5">
          <span class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
            01. Bezplatný sprievodca po zadržaní
          </span>
          <h2 class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
            Krízový checklist od prvého dňa po kontrole
          </h2>
          <p class="mt-2 text-xs leading-relaxed text-slate-600">
            Odškrtnite si kroky, ktoré ste už absolvovali. Stav sa ukladá priamo vo vašom prehliadači a prepája sa s modulom Môj prípad.
          </p>

          <div class="mt-5 rounded-xl border border-[#E5E0D5] bg-white p-5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-semibold text-[#0F1D36]">Priebeh krízového sprievodcu</span>
              <span class="font-mono-tabular font-semibold text-[#166534]">
                {{ caseState.secondStartChecklistDoneIds().length }} / {{ checklistItems.length }} splnené
              </span>
            </div>
            <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-200">
              <div
                class="h-full bg-[#166534] transition-all duration-200"
                [style.width.%]="(caseState.secondStartChecklistDoneIds().length / checklistItems.length) * 100"
              ></div>
            </div>
          </div>
        </div>

        <div class="space-y-3 lg:col-span-7">
          @for (item of checklistItems; track item.id) {
            @let isDone = caseState.secondStartChecklistDoneIds().includes(item.id);
            <div
              role="button"
              tabindex="0"
              (click)="caseState.toggleSecondStartChecklist(item.id)"
              (keydown.enter)="caseState.toggleSecondStartChecklist(item.id)"
              (keydown.space)="caseState.toggleSecondStartChecklist(item.id)"
              [class]="
                isDone
                  ? 'cursor-pointer rounded-xl border border-[#166534]/40 bg-white p-5 transition-colors'
                  : 'cursor-pointer rounded-xl border border-[#E5E0D5] bg-white p-5 transition-colors hover:border-[#0F1D36]/50'
              "
            >
              <div class="flex items-start justify-between gap-4">
                <div class="flex items-start gap-3.5">
                  <span
                    aria-hidden="true"
                    class="mt-0.5 flex h-6 w-6 items-center justify-center rounded border shrink-0"
                    [class.border-[#166534]]="isDone"
                    [class.bg-[#166534]]="isDone"
                    [class.text-white]="isDone"
                    [class.border-slate-300]="!isDone"
                  >
                    @if (isDone) {
                      <mat-icon class="text-[16px]">check</mat-icon>
                    }
                  </span>
                  <div>
                    <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span class="font-mono-tabular font-semibold text-[#B45309]">Krok {{ item.stepNumber }}</span>
                      <span aria-hidden="true">·</span>
                      <span>{{ item.timeframe }}</span>
                      <span aria-hidden="true">·</span>
                      <span>{{ item.legalNote }}</span>
                    </div>
                    <h3
                      class="mt-1 font-serif-editorial text-lg font-semibold text-[#0F1D36]"
                      [class.line-through]="isDone"
                    >
                      {{ item.title }}
                    </h3>
                    <p class="mt-1 text-xs leading-relaxed text-slate-600">
                      {{ item.description }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Section 2: Low-Income Aid & Social Assistance -->
      <section class="border-t border-[#E5E0D5] pt-10">
        <div class="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span class="text-xs font-semibold uppercase tracking-wider text-[#166534]">
              02. Pomoc pre vodičov s nízkym príjmom
            </span>
            <h2 class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
              Bezplatná prvá orientácia a znížené sadzby vyšetrení
            </h2>
          </div>
          <a
            routerLink="/odbornici"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F1D36] hover:text-[#B45309]"
          >
            <span>Zobraziť odborníkov v režime Druhý štart ({{ lowIncomeSpecialists.length }})</span>
            <mat-icon class="text-[16px]">arrow_forward</mat-icon>
          </a>
        </div>

        <div class="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6">
            <div class="text-xs font-semibold text-[#166534]">Štátna bezplatná právna pomoc</div>
            <h3 class="mt-1.5 font-serif-editorial text-lg font-semibold text-[#0F1D36]">
              Centrum právnej pomoci (CPP)
            </h3>
            <p class="mt-2 text-xs leading-relaxed text-slate-600">
              Centrum právnej pomoci posudzuje splnenie zákonných podmienok vrátane príjmu, majetku a typu veci. Nárok ani bezplatné zastupovanie nie sú automatické; aktuálne podmienky a dostupnú pomoc si overte priamo v centre.
            </p>
            <div class="mt-4 border-t border-[#E5E0D5] pt-3 font-mono-tabular text-xs text-slate-700">
              Infolinka CPP: 0650 105 100 · centrumpravnejpomoci.sk
            </div>
          </div>

          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6">
            <div class="text-xs font-semibold text-[#B45309]">Splátkový kalendár pokuty</div>
            <h3 class="mt-1.5 font-serif-editorial text-lg font-semibold text-[#0F1D36]">
              Žiadosť o odklad alebo splátky pokuty
            </h3>
            <p class="mt-2 text-xs leading-relaxed text-slate-600">
              Ak vám bola uložená pokuta a máte ťažkosti s jej úhradou, overte u príslušného orgánu, či možno požiadať o odklad alebo splátky. Podmienky prípadného upustenia od zákazu závisia od druhu konania a zákonných výnimiek.
            </p>
            <div class="mt-4 border-t border-[#E5E0D5] pt-3 text-xs text-slate-700">
              Priložte potvrdenie o príjme alebo evidencii na ÚPSVaR
            </div>
          </div>

          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6">
            <div class="text-xs font-semibold text-[#0F1D36]">Partnerské ambulancie Druhý štart</div>
            <h3 class="mt-1.5 font-serif-editorial text-lg font-semibold text-[#0F1D36]">
              Psychotesty a poradenstvo na časti
            </h3>
            <p class="mt-2 text-xs leading-relaxed text-slate-600">
              V našom katalógu označujeme dopravných psychológov a advokátov, ktorí osamelým rodičom a uchádzačom o zamestnanie poskytujú zľavu 20 % alebo rozloženie poplatku za odborné poradenstvo na viacero splátok.
            </p>
            <div class="mt-4 border-t border-[#E5E0D5] pt-3 text-xs">
              <a routerLink="/odbornici" class="font-semibold text-[#B45309] hover:text-[#92400E]">
                Vyfiltrovať zapojených partnerov →
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 3: Interactive Prevention Quiz & Residual Alcohol Calculator -->
      <section class="border-t border-[#E5E0D5] pt-10">
        <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <!-- Left 7 Cols: Interactive Prevention Quiz -->
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs lg:col-span-7">
            <div class="flex items-center justify-between border-b border-[#E5E0D5] pb-4">
              <div>
                <span class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  03. Prevencia alkoholu a drog za volantom
                </span>
                <h2 class="mt-1 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                  Interaktívny test: Poznáte zákonné limity a odbúravanie?
                </h2>
              </div>
              <span class="font-mono-tabular text-xs font-semibold text-[#0F1D36]">
                Skóre: {{ correctAnswersCount() }} / {{ quizQuestions.length }}
              </span>
            </div>

            <div class="mt-5 space-y-6">
              @for (q of quizQuestions; track q.id; let qi = $index) {
                @let selectedOpt = selectedAnswers()[q.id];
                <div class="border-b border-[#E5E0D5] pb-5 last:border-b-0 last:pb-0">
                  <div class="text-sm font-semibold text-[#0F1D36]">
                    {{ qi + 1 }}. {{ q.question }}
                  </div>
                  <div class="mt-3 space-y-2">
                    @for (opt of q.options; track opt; let oi = $index) {
                      <button
                        type="button"
                        (click)="answerQuiz(q.id, oi)"
                        [class]="getQuizOptionClass(q.id, oi, q.correctIndex)"
                      >
                        <span>{{ opt }}</span>
                      </button>
                    }
                  </div>
                  @if (selectedOpt !== undefined) {
                    <div
                      class="mt-3 rounded-lg p-3 text-xs leading-relaxed"
                      [class.bg-emerald-50]="selectedOpt === q.correctIndex"
                      [class.text-[#166534]]="selectedOpt === q.correctIndex"
                      [class.bg-amber-50]="selectedOpt !== q.correctIndex"
                      [class.text-[#92400E]]="selectedOpt !== q.correctIndex"
                    >
                      <strong>
                        {{ selectedOpt === q.correctIndex ? 'Správne:' : 'Vysvetlenie:' }}
                      </strong>
                      {{ q.explanation }}
                    </div>
                  }
                </div>
              }
            </div>
            <div class="mt-5 border-t border-[#E5E0D5] pt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span class="text-slate-600">Chcete si overiť odbúravanie po večernom pití po hodinách?</span>
              <a
                routerLink="/alkohol-kalkulacka"
                class="inline-flex items-center gap-1 font-semibold text-[#B45309] hover:text-[#92400E]"
              >
                <span>Otvoriť Kalkulačku zostatkového alkoholu</span>
                <mat-icon class="text-[16px]">arrow_forward</mat-icon>
              </a>
            </div>
          </div>

          <!-- Right 5 Cols: Safe Alternative Transport Database & Rights Guide -->
          <div class="space-y-6 lg:col-span-5">
            <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-semibold uppercase tracking-wider text-[#0F1D36]">
                  04. Databáza bezpečných možností dopravy
                </span>
                <a
                  routerLink="/riesenia"
                  class="text-xs font-semibold text-[#B45309] hover:text-[#92400E] whitespace-nowrap shrink-0"
                >
                  Celý prehľad riešení →
                </a>
              </div>
              <h2 class="mt-1 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Ako bezpečne dochádzať počas zadržania preukazu
              </h2>
              <p class="mt-1 text-xs text-slate-600">
                Ak nemáte povolenú ďalšiu jazdu alebo máte uložený zákaz, neveďte vozidlo. Právne následky závisia od okolností a príslušného rozhodnutia. Využite náhradnú dopravu:
              </p>

              <div class="mt-4 divide-y divide-[#E5E0D5] text-xs">
                <div class="py-3">
                  <div class="font-semibold text-[#0F1D36]">Integrované dopravné systémy (IDS BK, IDS Východ, Žilina)</div>
                  <p class="mt-0.5 text-slate-600">
                    Predplatné mesačné alebo štvrťročné lístky kombinujúce vlak, prímestský autobus a MHD so zľavou až 50 % oproti jednorazovým cestovným lístkom.
                  </p>
                </div>
                <div class="py-3">
                  <div class="font-semibold text-[#0F1D36]">ZSSK — Regionálne vlaky a traťové predplatné</div>
                  <p class="mt-0.5 text-slate-600">
                    Týždenné a mesačné traťové lístky na dochádzanie do zamestnania s garanciou prestupových uzlov.
                  </p>
                </div>
                <div class="py-3">
                  <div class="font-semibold text-[#0F1D36]">Drink & Drive / Odvoz vášho vozidla domov</div>
                  <p class="mt-0.5 text-slate-600">
                    Ak ste požili alkohol alebo vám bol na mieste zadržaný preukaz bez povolenia jazdy, využite profesionálneho náhradného vodiča alebo asistenčný odťah z PZP.
                  </p>
                </div>
                <div class="py-3">
                  <div class="font-semibold text-[#0F1D36]">Mikromobilita a e-bicykle do 25 km/h</div>
                  <p class="mt-0.5 text-slate-600">
                    Pri elektrobicykli záleží na jeho právnej kategórii a technických parametroch. Aj cyklista musí dodržiavať pravidlá o alkohole; pri pochybnostiach nejazdite.
                  </p>
                </div>
              </div>
            </div>

            <!-- Practical Legal Rights Digest -->
            <div class="rounded-xl border border-[#E5E0D5] bg-[#0F1D36] p-6 text-white">
              <div class="text-xs font-semibold uppercase tracking-wider text-amber-400">
                05. Práva a povinnosti vodiča pri kontrole
              </div>
              <h3 class="mt-1 font-serif-editorial text-lg font-semibold">
                Tri fakty, ktoré by mal poznať každý vodič na Slovensku
              </h3>
              <ul class="mt-3 space-y-2.5 text-xs leading-relaxed text-stone-200">
                <li>
                  <strong class="text-white">1. Potvrdenie o zadržaní:</strong> Policajt vám musí vydať potvrdenie a preukaz odoslať dopravnému inšpektorátu najneskôr nasledujúci pracovný deň.
                </li>
                <li>
                  <strong class="text-white">2. Vyšetrenie a odber krvi:</strong> Ak máte pochybnosti o výsledku, oznámte ich policajtovi. Podmienky a postup vyšetrenia vrátane prípadného odberu krvi závisia od okolností a zákonného postupu.
                </li>
                <li>
                  <strong class="text-white">3. Zánik dôvodov zadržania:</strong> Orgán PZ je povinný v každom štádiu konania skúmať, či dôvody zadržania trvajú; ak pominú, preukaz musí bezodkladne vrátiť.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <!-- Section 6: Downloadable Social Banners & Brand Logo Gallery -->
      <section id="banery" class="scroll-mt-24 border-t border-[#E5E0D5] pt-10 space-y-6">
        <div class="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              06. Galéria banerov a loga na stiahnutie
            </span>
            <h2 class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
              Oficiálne vizuály pre sociálne siete, partnerov a prevenciu
            </h2>
            <p class="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-600">
              Autoškoly, dopravní psychológovia, advokátske kancelárie aj verejnosť si môžu bezplatne stiahnuť pripravené banery a vektorové logo portálu zadrzanyvodicak.sk na šírenie prevencie a projektu Druhý štart.
            </p>
          </div>
          <div class="font-mono-tabular text-xs text-slate-500">
            Voľné šírenie s uvedením zdroja zadrzanyvodicak.sk
          </div>
        </div>

        <!-- Brand Logo Suite Downloads -->
        <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 lg:col-span-5">
            <div class="flex items-center gap-4">
              <div class="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl border border-[#E5E0D5] bg-[#FBF9F5] p-2.5">
                <img
                  src="/brand/logo-mark.svg"
                  alt="Kruhové logo zadrzanyvodicak.sk — cesta a paragraf"
                  width="64"
                  height="64"
                  class="h-14 w-14"
                />
              </div>
              <div>
                <div class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">Kruhový znak</div>
                <h3 class="mt-0.5 font-serif-editorial text-lg font-semibold text-[#0F1D36]">
                  Cesta a paragraf (§)
                </h3>
                <p class="mt-1 text-xs text-slate-600">
                  Hlavná ikona portálu pre web, sociálne profily a tlačové podklady.
                </p>
              </div>
            </div>
            <div class="mt-5 flex flex-wrap items-center gap-2 border-t border-[#E5E0D5] pt-4">
              <a
                href="/brand/logo-mark.svg"
                download="zadrzanyvodicak-logo-znak.svg"
                class="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D36] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D]"
              >
                <mat-icon class="text-[15px]">download</mat-icon>
                <span>SVG (tmavé)</span>
              </a>
              <a
                href="/brand/logo-mark-light.svg"
                download="zadrzanyvodicak-logo-znak-svetle.svg"
                class="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-3 py-2 text-xs font-semibold text-[#0F1D36] transition-colors hover:border-[#0F1D36]"
              >
                <mat-icon class="text-[15px]">download</mat-icon>
                <span>SVG (svetlé)</span>
              </a>
              <a
                href="/brand/logo-mark-512.png"
                download="zadrzanyvodicak-logo-512x512.png"
                class="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0F1D36]"
              >
                <mat-icon class="text-[15px]">image</mat-icon>
                <span>PNG 512 px</span>
              </a>
            </div>
          </div>

          <div class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6 lg:col-span-7">
            <div class="overflow-hidden rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] p-3">
              <img
                src="/brand/logo-horizontal.png"
                alt="Horizontálne logo zadrzanyvodicak.sk"
                width="1200"
                height="320"
                class="h-auto w-full max-h-[116px] object-contain"
              />
            </div>
            <div class="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E0D5] pt-4">
              <div class="text-xs text-slate-600">
                <strong class="text-[#0F1D36]">Horizontálne logo</strong> · 1200 × 320 px · vhodné pre hlavičky a partnerov
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <a
                  href="/brand/logo-horizontal.svg"
                  download="zadrzanyvodicak-logo-horizontalne.svg"
                  class="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D36] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D]"
                >
                  <mat-icon class="text-[15px]">download</mat-icon>
                  <span>Stiahnuť SVG</span>
                </a>
                <a
                  href="/brand/logo-horizontal.png"
                  download="zadrzanyvodicak-logo-horizontalne.png"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-[#E5E0D5] bg-white px-3 py-2 text-xs font-semibold text-[#0F1D36] transition-colors hover:border-[#0F1D36]"
                >
                  <mat-icon class="text-[15px]">image</mat-icon>
                  <span>Stiahnuť PNG</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <!-- Social & OpenGraph Banners Grid -->
        <div class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          @for (banner of bannerGallery; track banner.id) {
            <article class="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E5E0D5] bg-white shadow-xs">
              <div class="border-b border-[#E5E0D5] bg-[#0F1D36]/5 p-3">
                <img
                  [src]="banner.previewSrc"
                  [alt]="banner.title"
                  loading="lazy"
                  class="w-full rounded-lg border border-[#E5E0D5]/80 object-cover"
                  [class]="banner.aspectClass"
                />
              </div>
              <div class="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div class="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-slate-500">
                    <span class="font-semibold text-[#B45309]">{{ banner.dimensions }}</span>
                    <span>{{ banner.format }}</span>
                  </div>
                  <h3 class="mt-1.5 font-serif-editorial text-lg font-semibold text-[#0F1D36]">
                    {{ banner.title }}
                  </h3>
                  <p class="mt-1 text-xs leading-relaxed text-slate-600">
                    {{ banner.usage }}
                  </p>
                </div>
                <div class="mt-4 border-t border-[#E5E0D5] pt-3.5">
                  <a
                    [href]="banner.downloadSrc"
                    [attr.download]="banner.fileName"
                    class="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#0F1D36]/20 bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#0F1D36] transition-colors hover:bg-[#0F1D36] hover:text-white"
                  >
                    <mat-icon class="text-[16px]">download</mat-icon>
                    <span>Stiahnuť baner ({{ banner.format }})</span>
                  </a>
                </div>
              </div>
            </article>
          }
        </div>
      </section>
    </div>
  `,
})
export class SecondStartPage {
  readonly caseState = inject(CaseState);
  private readonly seoMeta = inject(SeoMeta);

  readonly checklistItems = SECOND_START_CHECKLIST;
  readonly quizQuestions = PREVENTION_QUIZ_QUESTIONS;
  readonly lowIncomeSpecialists = SPECIALISTS_CATALOG.filter((s) => s.lowIncomeFriendly);
  readonly bannerGallery = SOCIAL_BANNERS_GALLERY;

  readonly selectedAnswers = signal<Record<string, number>>({});

  constructor() {
    this.seoMeta.updatePageMeta({
      title: 'Druhý štart za volantom (Pomoc, prevencia a banery) — zadrzanyvodicak.sk',
      description:
        'Verejnoprospešná iniciatíva Druhý štart za volantom: bezplatný krízový sprievodca po zadržaní vodičáku, prevencia alkoholu a galéria banerov na stiahnutie.',
      canonicalPath: '/druhy-start',
      ogImagePath: '/banners/druhy-start-share.png',
    });
  }

  readonly correctAnswersCount = computed(() => {
    const ans = this.selectedAnswers();
    return this.quizQuestions.filter((q) => ans[q.id] === q.correctIndex).length;
  });

  answerQuiz(questionId: string, optionIndex: number): void {
    this.selectedAnswers.update((prev) => ({
      ...prev,
      [questionId]: optionIndex,
    }));
  }

  getQuizOptionClass(questionId: string, optionIndex: number, correctIndex: number): string {
    const selected = this.selectedAnswers()[questionId];
    const base =
      'flex w-full items-center justify-between rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors ';
    if (selected === undefined) {
      return base + 'border-[#E5E0D5] bg-[#FBF9F5] text-[#0F1D36] hover:border-[#0F1D36]';
    }
    if (optionIndex === correctIndex) {
      return base + 'border-[#166534] bg-emerald-50 font-semibold text-[#166534]';
    }
    if (selected === optionIndex) {
      return base + 'border-[#991B1B] bg-red-50 font-semibold text-[#991B1B]';
    }
    return base + 'border-[#E5E0D5] bg-white text-slate-500';
  }
}
