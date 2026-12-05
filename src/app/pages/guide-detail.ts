import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { MatIconModule } from '@angular/material/icon';
import { CaseState } from '../core/case-state';
import { LEGAL_GUIDES, LegalGuideArticle } from '../core/seo-content';
import { SeoMeta } from '../core/seo-meta';

@Component({
  selector: 'app-guide-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
      <!-- Breadcrumb Navigation -->
      <nav aria-label="Navigačná cesta" class="mb-6 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <a routerLink="/" class="hover:text-[#0F1D36]">Domov</a>
        <span aria-hidden="true">/</span>
        <a routerLink="/poradna" class="hover:text-[#0F1D36]">Poradňa</a>
        <span aria-hidden="true">/</span>
        <span class="text-[#0F1D36] font-medium">{{ article().categoryLabel }}</span>
      </nav>

      <!-- Editorial 70 / 30 Asymmetric Reading Layout -->
      <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <!-- Main Reading Column (8 cols, constrained prose width) -->
        <article class="lg:col-span-8 min-w-0">
          <header class="border-b border-[#E5E0D5] pb-6">
            <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
              <span class="font-semibold text-[#B45309]">{{ article().categoryLabel }}</span>
              <span aria-hidden="true">·</span>
              <span class="font-mono-tabular">{{ article().legalBasis }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ article().readTimeMinutes }} min čítania</span>
              <span aria-hidden="true">·</span>
              <span>{{ article().updatedLabel }}</span>
            </div>

            <h1 class="mt-3 font-serif-editorial text-2xl sm:text-3xl font-semibold leading-tight text-[#0F1D36] lg:text-4xl">
              {{ article().title }}
            </h1>

            <p class="mt-4 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-700">
              {{ article().lead }}
            </p>
          </header>

          <!-- Warning / Boundary Callout (hairline border, no thick left bar) -->
          <div class="mt-6 rounded-xl border border-[#E5E0D5] bg-white p-5">
            <div class="flex items-start gap-3">
              <mat-icon class="mt-0.5 text-[#B45309] shrink-0">gavel</mat-icon>
              <div class="text-xs leading-relaxed text-slate-700">
                <strong class="text-[#0F1D36]">Právna hranica:</strong> {{ article().warningNote }}
              </div>
            </div>
          </div>

          <p class="mt-4 text-sm leading-relaxed text-slate-700">Informácie vychádzajú zo znenia predpisov účinného k 5. 12. 2026. Pri starších prípadoch sa môže uplatniť iné časové znenie a prechodné ustanovenia. Nejde o individuálne právne poradenstvo.</p>
          <p class="mt-2 text-sm"><a href="https://static.slov-lex.sk/static/SK/ZZ/2009/8/20261201.html" target="_blank" rel="noopener noreferrer" class="font-semibold text-[#B45309] underline">Zákon o cestnej premávke</a> · <a href="https://static.slov-lex.sk/static/SK/ZZ/1990/372/" target="_blank" rel="noopener noreferrer" class="font-semibold text-[#B45309] underline">Zákon o priestupkoch</a> · <a href="https://static.slov-lex.sk/static/SK/ZZ/2005/300/" target="_blank" rel="noopener noreferrer" class="font-semibold text-[#B45309] underline">Trestný zákon</a> (Slov-Lex)</p>

          <!-- Editorial Article Sections -->
          <div class="mt-8 max-w-2xl space-y-8">
            @for (sec of article().sections; track sec.heading; let idx = $index) {
              <section class="space-y-3">
                <h2 class="font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
                  0{{ idx + 1 }}. {{ sec.heading }}
                </h2>
                @for (p of sec.paragraphs; track p) {
                  <p class="text-[15px] leading-relaxed text-slate-700">
                    {{ p }}
                  </p>
                }
                @if (sec.bullets && sec.bullets.length > 0) {
                  <ul class="mt-3 space-y-2 border-t border-[#E5E0D5] pt-3 text-sm leading-relaxed text-slate-700">
                    @for (b of sec.bullets; track b) {
                      <li class="flex items-start gap-2.5">
                        <span aria-hidden="true" class="font-semibold text-[#B45309]">—</span>
                        <span>{{ b }}</span>
                      </li>
                    }
                  </ul>
                }
              </section>
            }
          </div>

          <!-- Interactive FAQ Section -->
          @if (article().faqs.length > 0) {
            <section class="mt-10 max-w-2xl border-t border-[#E5E0D5] pt-8">
              <span class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                Časté otázky vodičov
              </span>
              <h2 class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
                Odpovede z praxe slovenských konaní
              </h2>

              <div class="mt-4 divide-y divide-[#E5E0D5] rounded-xl border border-[#E5E0D5] bg-white">
                @for (faq of article().faqs; track faq.question; let fi = $index) {
                  <div>
                    <button
                      type="button"
                      (click)="toggleFaq(fi)"
                      [attr.aria-expanded]="openFaqIndex() === fi"
                      class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-[#0F1D36] hover:bg-[#FBF9F5]"
                    >
                      <span>{{ faq.question }}</span>
                      <mat-icon class="text-[18px] text-slate-500 shrink-0">
                        {{ openFaqIndex() === fi ? 'expand_less' : 'expand_more' }}
                      </mat-icon>
                    </button>
                    @if (openFaqIndex() === fi) {
                      <div class="px-5 pb-4 text-xs leading-relaxed text-slate-600">
                        {{ faq.answer }}
                      </div>
                    }
                  </div>
                }
              </div>
            </section>
          }
        </article>

        <!-- Right Sticky Action & Margin Rail (4 cols) -->
        <aside class="space-y-6 lg:col-span-4 lg:sticky lg:top-24">
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-sm">
            <div class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
              Riešiť tento prípad ihneď
            </div>
            <h2 class="mt-1 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
              Prepojené nástroje k tomuto sprievodcovi
            </h2>
            <p class="mt-1.5 text-xs leading-relaxed text-slate-600">
              Spustite si prednastavený výpočet lehôt a nákladov alebo rovno otvorte príslušný vzor podania.
            </p>

            <div class="mt-5 space-y-2.5">
              <button
                type="button"
                (click)="launchScenarioInCalculator()"
                class="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#92400E]"
              >
                <mat-icon class="text-[18px]">calculate</mat-icon>
                <span>Spustiť kalkulačku pre túto situáciu</span>
              </button>

              @if (article().recommendedReason !== 'execution') {
              <button
                type="button"
                (click)="launchRecommendedDocument()"
                class="flex w-full items-center justify-center gap-2 rounded-lg border border-[#0F1D36] bg-white px-4 py-2.5 text-xs font-semibold text-[#0F1D36] transition-colors hover:bg-stone-100"
              >
                <mat-icon class="text-[18px]">description</mat-icon>
                <span>Otvoriť vzor a overiť jeho vhodnosť (9–19 €)</span>
              </button>
              }

              <a
                routerLink="/odbornici"
                class="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0F1D36]"
              >
                <mat-icon class="text-[18px]">person_search</mat-icon>
                <span>Prepojiť na advokáta / psychológa</span>
              </a>
            </div>
          </div>

          <!-- Related Guides -->
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6">
            <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Súvisiaci sprievodcovia
            </h3>
            <ul class="mt-3 divide-y divide-[#E5E0D5]">
              @for (rel of relatedGuides(); track rel.slug) {
                <li class="py-3 first:pt-0 last:pb-0">
                  <a
                    [routerLink]="['/poradna', rel.slug]"
                    class="block text-xs font-semibold text-[#0F1D36] hover:text-[#B45309] leading-snug"
                  >
                    {{ rel.title }}
                  </a>
                  <span class="mt-1 block text-[11px] text-slate-500">
                    {{ rel.categoryLabel }} · {{ rel.readTimeMinutes }} min čítania
                  </span>
                </li>
              }
            </ul>
          </div>
        </aside>
      </div>
    </div>
  `,
})
export class GuideDetailPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly caseState = inject(CaseState);
  private readonly seoMeta = inject(SeoMeta);

  private readonly slug = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('slug') ?? '')),
    { initialValue: '' }
  );

  readonly openFaqIndex = signal<number | null>(0);

  readonly article = computed<LegalGuideArticle>(() => {
    const s = this.slug();
    return LEGAL_GUIDES.find((g) => g.slug === s) ?? LEGAL_GUIDES[0];
  });

  readonly relatedGuides = computed(() => {
    const current = this.article();
    return LEGAL_GUIDES.filter((g) => g.slug !== current.slug).slice(0, 3);
  });

  constructor() {
    effect(() => {
      const a = this.article();
      this.openFaqIndex.set(0);
      this.seoMeta.updatePageMeta({
        title: `${a.title} — zadrzanyvodicak.sk`,
        description: a.metaDescription,
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: a.faqs.map((faq) => ({
            '@type': 'Question',
            name: faq.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: faq.answer,
            },
          })),
        },
      });
    });
  }

  toggleFaq(index: number): void {
    this.openFaqIndex.update((curr) => (curr === index ? null : index));
  }

  launchScenarioInCalculator(): void {
    const a = this.article();
    const current = this.caseState.activeInput();
    this.caseState.calculationDraft.set({
      ...current,
      reason: a.recommendedReason,
      alcoholValue: a.recommendedAlcoholPermille ?? current.alcoholValue,
      alcoholUnit: 'permille',
    });
    this.router.navigate(['/kalkulacka']);
  }

  launchRecommendedDocument(): void {
    const a = this.article();
    this.caseState.preselectedTemplateId.set(a.recommendedDocumentId);
    this.router.navigate(['/dokumenty']);
  }
}
