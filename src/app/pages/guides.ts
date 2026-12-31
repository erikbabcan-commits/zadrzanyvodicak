import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { GuideCategory, LEGAL_GUIDES } from '../core/seo-content';
import { SeoMeta } from '../core/seo-meta';

@Component({
  selector: 'app-guides',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12">
      <!-- Header -->
      <div class="border-b border-[#E5E0D5] pb-6">
        <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
          <span class="font-semibold text-[#B45309]">Právno-informačná poradňa</span>
          <span aria-hidden="true">·</span>
          <span>{{ allGuides.length }} hĺbkových sprievodcov podľa legislatívy SR (2026)</span>
          <span aria-hidden="true">·</span>
          <span>Bezplatný prístup</span>
        </div>
        <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
          Poradňa a sprievodcovia po zadržaní vodičského preukazu
        </h1>
        <p class="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Zrozumiteľné a vecné rozbory najčastejších situácií slovenských vodičov — od alkoholu pod aj nad 1 promile (§ 289 TZ), cez nezaplatenú blokovú pokutu (§ 71), až po žiadosť o upustenie po polovici zákazu a dopravného psychológa.
        </p>
      </div>

      <!-- Filter Bar -->
      <div class="mt-6 flex flex-col justify-between gap-4 rounded-xl border border-[#E5E0D5] bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div class="flex flex-wrap items-center gap-1 rounded-lg bg-[#FBF9F5] p-1">
          <button
            type="button"
            (click)="selectedCategory.set('all')"
            [class]="
              selectedCategory() === 'all'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Všetky témy ({{ allGuides.length }})
          </button>
          <button
            type="button"
            (click)="selectedCategory.set('alkohol')"
            [class]="
              selectedCategory() === 'alkohol'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Alkohol & § 289 TZ
          </button>
          <button
            type="button"
            (click)="selectedCategory.set('lehoty')"
            [class]="
              selectedCategory() === 'lehoty'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Lehoty & vrátenie VP
          </button>
          <button
            type="button"
            (click)="selectedCategory.set('psychotesty')"
            [class]="
              selectedCategory() === 'psychotesty'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Psychotesty & autoškola
          </button>
          <button
            type="button"
            (click)="selectedCategory.set('pokuty')"
            [class]="
              selectedCategory() === 'pokuty'
                ? 'rounded-md bg-[#0F1D36] px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap shrink-0'
                : 'rounded-md px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
            "
          >
            Pokuty & exekúcie
          </button>
        </div>

        <input
          id="guides-search"
          type="text"
          aria-label="Hľadať sprievodcu podľa témy alebo paragrafu"
          [value]="searchQuery()"
          (input)="onSearch($event)"
          placeholder="Hľadať paragraf alebo situáciu..."
          class="w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3.5 py-2 text-xs text-[#0F1D36] lg:w-64 focus:border-[#0F1D36] focus:outline-none"
        />
      </div>

      <!-- Guides Editorial Grid -->
      @if (filteredGuides().length === 0) {
        <div class="mt-8 rounded-xl border border-[#E5E0D5] bg-white p-10 text-center">
          <mat-icon class="text-slate-400">article</mat-icon>
          <h2 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
            Nenašli sme sprievodcu pre zadané kľúčové slovo
          </h2>
          <p class="mt-1 text-xs text-slate-600">
            Zrušte filter alebo použite bezplatnú Kalkulačku vrátenia vodičského preukazu.
          </p>
          <button
            type="button"
            (click)="resetFilters()"
            class="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D36] px-4 py-2 text-xs font-semibold text-white"
          >
            <mat-icon class="text-[16px]">refresh</mat-icon>
            <span>Zobraziť všetkých sprievodcov</span>
          </button>
        </div>
      } @else {
        <div class="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          @for (guide of filteredGuides(); track guide.slug) {
            <article class="flex flex-col justify-between rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs transition-colors hover:border-[#0F1D36]/40">
              <div>
                <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span class="font-semibold text-[#B45309]">{{ guide.categoryLabel }}</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ guide.readTimeMinutes }} min čítania</span>
                  <span aria-hidden="true">·</span>
                  <span>{{ guide.updatedLabel }}</span>
                </div>

                <h2 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36] leading-snug">
                  <a [routerLink]="['/poradna', guide.slug]" class="hover:text-[#B45309] transition-colors">
                    {{ guide.title }}
                  </a>
                </h2>

                <p class="mt-2 text-xs leading-relaxed text-slate-600">
                  {{ guide.lead }}
                </p>
              </div>

              <div class="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E0D5] pt-4">
                <span class="font-mono-tabular text-[11px] text-slate-500">
                  {{ guide.legalBasis }}
                </span>
                <a
                  [routerLink]="['/poradna', guide.slug]"
                  class="inline-flex items-center gap-1 text-xs font-semibold text-[#0F1D36] hover:text-[#B45309] whitespace-nowrap shrink-0"
                >
                  <span>Čítať sprievodcu</span>
                  <mat-icon class="text-[16px]">arrow_forward</mat-icon>
                </a>
              </div>
            </article>
          }
        </div>
      }

      <!-- Related Calculators Strip -->
      <div class="mt-12 rounded-xl border border-[#E5E0D5] bg-[#0F1D36] p-7 text-white">
        <div class="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div class="lg:col-span-8">
            <div class="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Potrebujete orientačný prehľad pre svoj prípad?
            </div>
            <h2 class="mt-1 font-serif-editorial text-2xl font-semibold">
              Prepojte právne informácie s našimi bezplatnými kalkulačkami
            </h2>
            <p class="mt-1.5 text-xs leading-relaxed text-stone-300">
              Pozrite si orientačný prehľad postupu alebo model odbúravania alkoholu. Právne lehoty overte podľa rozhodnutia; model neurčuje bezpečný čas jazdy.
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
            <a
              routerLink="/kalkulacka"
              class="inline-flex items-center gap-1.5 rounded-lg bg-[#B45309] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#92400E] whitespace-nowrap shrink-0"
            >
              <mat-icon class="text-[16px]">calculate</mat-icon>
              <span>Kalkulačka vrátenia VP</span>
            </a>
            <a
              routerLink="/alkohol-kalkulacka"
              class="inline-flex items-center gap-1.5 rounded-lg border border-white/50 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/20 whitespace-nowrap shrink-0"
            >
              <mat-icon class="text-[16px]">schedule</mat-icon>
              <span>Zostatkový alkohol</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class GuidesPage {
  private readonly seoMeta = inject(SeoMeta);

  readonly allGuides = LEGAL_GUIDES;
  readonly selectedCategory = signal<'all' | GuideCategory>('all');
  readonly searchQuery = signal<string>('');

  readonly filteredGuides = computed(() => {
    const cat = this.selectedCategory();
    const q = this.searchQuery().trim().toLowerCase();
    return this.allGuides.filter((g) => {
      if (cat !== 'all' && g.category !== cat) {
        return false;
      }
      if (q) {
        const hay = `${g.title} ${g.lead} ${g.legalBasis} ${g.categoryLabel}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  });

  constructor() {
    this.seoMeta.updatePageMeta({
      title: 'Poradňa a sprievodcovia po zadržaní vodičáku — zadrzanyvodicak.sk',
      description:
        'Kompletná slovenská poradňa k zadržaniu vodičského preukazu: alkohol pod aj nad 1 promile (§ 289 TZ), bloková pokuta § 71, žiadosť po polovici zákazu, psychotesty a exekúcia.',
    });
  }

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  resetFilters(): void {
    this.selectedCategory.set('all');
    this.searchQuery.set('');
  }
}
