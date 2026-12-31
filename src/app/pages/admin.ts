import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import type { Unsubscribe } from 'firebase/firestore';
import { FirebaseService } from '../core/firebase.service';
import { CaseState } from '../core/case-state';
import { LoadingSpinner } from '../shared/loading-spinner';
import {
  InquiryStatus,
  PartnerInquiry,
  ServiceOrderStatus,
  ServicePackageOrder,
  SLOVAK_REGIONS,
  SlovakRegion,
} from '../core/legal-data';

const INQUIRY_STATUS_OPTIONS: InquiryStatus[] = [
  'Odoslaný kvalifikovaný dopyt',
  'V riešení',
  'Priradený partnerovi',
  'Vybavený',
];

const ORDER_STATUS_OPTIONS: ServiceOrderStatus[] = [
  'Evidovaná objednávka',
  'V riešení',
  'Čaká na podklady',
  'Dokončená',
];

@Component({
  selector: 'app-admin',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatIconModule, LoadingSpinner],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12 space-y-8">
      <!-- Header -->
      <div class="flex flex-col justify-between gap-4 border-b border-[#E5E0D5] pb-6 lg:flex-row lg:items-end">
        <div>
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            <span class="font-semibold text-[#B45309]">Interná administrácia portálu</span>
            <span aria-hidden="true">·</span>
            <span>Firebase Firestore (živá synchronizácia)</span>
          </div>
          <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
            Správa dopytov na odborníkov a objednávok Kompletného servisu
          </h1>
          <p class="mt-2 max-w-2xl text-sm text-slate-600">
            Centrálny prehľad prichádzajúcich dopytov od vodičov a objednávok balíkov asistencie (49–99 €) s priamou aktualizáciou stavu a exportom do CSV.
          </p>
        </div>

        @if (firebase.isAdmin()) {
          <div class="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              (click)="exportActiveTabCsv()"
              class="inline-flex items-center gap-1.5 rounded-lg border border-[#0F1D36]/60 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1D36] transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0"
            >
              <mat-icon class="text-[16px]">download</mat-icon>
              <span>Exportovať CSV</span>
            </button>

            <a
              routerLink="/moj-pripad"
              class="inline-flex items-center gap-1.5 rounded-lg border border-[#0F1D36]/60 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0"
            >
              <mat-icon class="text-[16px]">folder_special</mat-icon>
              <span>Môj prípad</span>
            </a>

            <button
              type="button"
              (click)="signOut()"
              class="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D36] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D] whitespace-nowrap shrink-0"
            >
              <mat-icon class="text-[16px]">logout</mat-icon>
              <span>Odhlásiť sa</span>
            </button>
          </div>
        }
      </div>

      @if (!firebase.authReady()) {
        <app-loading-spinner
          variant="card"
          label="Overujem prihlásenie a oprávnenia správcu..."
          sublabel="Pripájame sa k Firebase Authentication."
        />
      } @else if (!firebase.isAdmin()) {
        <!-- Locked Editorial Gate -->
        <div class="mx-auto max-w-xl rounded-xl border border-[#E5E0D5] bg-white p-8 shadow-xs">
          <div class="flex items-start gap-4">
            <div class="flex h-11 w-11 items-center justify-center rounded-lg bg-[#0F1D36] text-white shrink-0">
              <mat-icon class="text-[22px]">lock</mat-icon>
            </div>
            <div>
              <div class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                Obmedzený prístup
              </div>
              <h2 class="mt-1 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
                Administrácia je dostupná iba pre oprávneného správcu
              </h2>
              @if (!firebase.isAuthenticated()) {
                <p class="mt-2 text-xs leading-relaxed text-slate-600">
                  Pre zobrazenie evidovaných dopytov na advokátov a objednávok balíkov Kompletného servisu sa prihláste svojím overeným správcovským Google účtom.
                </p>
                <div class="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    (click)="signIn()"
                    [disabled]="firebase.authLoading()"
                    class="inline-flex items-center gap-2 rounded-lg bg-[#0F1D36] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D] disabled:opacity-60"
                  >
                    @if (firebase.authLoading()) {
                      <app-loading-spinner
                        variant="inline"
                        size="sm"
                        tone="light"
                        label="Prihlasujem cez Google..."
                      />
                    } @else {
                      <mat-icon class="text-[17px]">login</mat-icon>
                      <span>Prihlásiť sa cez Google</span>
                    }
                  </button>
                  <a
                    routerLink="/"
                    class="inline-flex items-center text-xs font-semibold text-slate-600 hover:text-[#0F1D36]"
                  >
                    Späť na úvod portálu
                  </a>
                </div>
              } @else {
                <p class="mt-2 text-xs leading-relaxed text-slate-600">
                  Aktuálne ste prihlásený ako <strong>{{ firebase.currentUser()?.email }}</strong>. Tento účet nemá oprávnenie správcu portálu zadrzanyvodicak.sk. Svoje vlastné podania a dopyty nájdete v sekcii Môj prípad.
                </p>
                <div class="mt-5 flex flex-wrap items-center gap-3">
                  <a
                    routerLink="/moj-pripad"
                    class="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D36] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#182B4D]"
                  >
                    <mat-icon class="text-[16px]">folder_special</mat-icon>
                    <span>Prejsť na Môj prípad</span>
                  </a>
                  <button
                    type="button"
                    (click)="signOut()"
                    class="inline-flex items-center gap-1.5 rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-4 py-2.5 text-xs font-semibold text-[#0F1D36] hover:bg-stone-100"
                  >
                    <mat-icon class="text-[16px]">logout</mat-icon>
                    <span>Odhlásiť sa a použiť správcovský účet</span>
                  </button>
                </div>
              }

              @if (firebase.authError()) {
                <div class="mt-4 rounded-lg border border-[#991B1B]/30 bg-red-50 px-3 py-2 text-xs text-[#991B1B]">
                  {{ firebase.authError() }}
                </div>
              }
            </div>
          </div>
        </div>
      } @else {
        <!-- Error Banner -->
        @if (firebase.syncError()) {
          <div class="flex items-start justify-between gap-3 rounded-xl border border-[#991B1B]/30 bg-red-50 px-4 py-3 text-xs text-[#991B1B]">
            <span>{{ firebase.syncError() }}</span>
            <button
              type="button"
              (click)="firebase.clearErrors()"
              class="font-semibold underline shrink-0"
            >
              Zavrieť
            </button>
          </div>
        }

        <!-- KPI Strip -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
            <div class="text-xs text-slate-500">Celkové dopyty na odborníkov</div>
            <div class="mt-1 font-mono-tabular text-2xl font-semibold text-[#0F1D36]">
              {{ inquiries().length }}
            </div>
            <div class="mt-1 text-xs text-slate-500">Advokáti, psychológovia, lekári, autoškoly</div>
          </div>

          <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
            <div class="text-xs text-slate-500">Čakajúce dopyty (nové)</div>
            <div class="mt-1 font-mono-tabular text-2xl font-semibold text-[#B45309]">
              {{ pendingInquiriesCount() }}
            </div>
            <div class="mt-1 text-xs text-slate-500">Stav: Odoslaný kvalifikovaný dopyt</div>
          </div>

          <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
            <div class="text-xs text-slate-500">Objednávky Kompletného servisu</div>
            <div class="mt-1 font-mono-tabular text-2xl font-semibold text-[#0F1D36]">
              {{ orders().length }}
            </div>
            <div class="mt-1 text-xs text-slate-500">
              Otvorené: <span class="font-mono-tabular font-semibold">{{ openOrdersCount() }}</span>
            </div>
          </div>

          <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
            <div class="text-xs text-slate-500">Evidovaná hodnota objednávok</div>
            <div class="mt-1 font-mono-tabular text-2xl font-semibold text-[#166534]">
              {{ totalOrdersValueEur() }} €
            </div>
            <div class="mt-1 text-xs text-slate-500">Súčet balíkov 49 € / 99 €</div>
          </div>
        </div>

        <!-- Tabs & Filter Bar -->
        <div class="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E0D5] bg-white p-4 shadow-xs lg:flex-row lg:items-center">
          <div class="flex flex-wrap items-center gap-1 rounded-lg bg-[#FBF9F5] p-1">
            <button
              type="button"
              (click)="setTab('inquiries')"
              [class]="
                activeTab() === 'inquiries'
                  ? 'rounded-md bg-[#0F1D36] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs whitespace-nowrap shrink-0'
                  : 'rounded-md px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
              "
            >
              Dopyty na odborníkov ({{ inquiries().length }})
            </button>
            <button
              type="button"
              (click)="setTab('orders')"
              [class]="
                activeTab() === 'orders'
                  ? 'rounded-md bg-[#0F1D36] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs whitespace-nowrap shrink-0'
                  : 'rounded-md px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1D36] whitespace-nowrap shrink-0'
              "
            >
              Objednávky 49–99 € ({{ orders().length }})
            </button>
          </div>

          <div class="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 w-full lg:w-auto">
            <select
              id="admin-filter-region"
              aria-label="Filter podľa kraja"
              [value]="selectedRegion()"
              (change)="onRegionChange($event)"
              class="w-full sm:w-auto rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 sm:py-1.5 text-xs font-medium text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
            >
              <option value="all">Všetky kraje SR</option>
              @for (reg of regions; track reg) {
                <option [value]="reg">{{ reg }}</option>
              }
            </select>

            <select
              id="admin-filter-status"
              aria-label="Filter podľa stavu"
              [value]="selectedStatus()"
              (change)="onStatusFilterChange($event)"
              class="w-full sm:w-auto rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 sm:py-1.5 text-xs font-medium text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
            >
              <option value="all">Všetky stavy</option>
              @if (activeTab() === 'inquiries') {
                @for (st of inquiryStatuses; track st) {
                  <option [value]="st">{{ st }}</option>
                }
              } @else {
                @for (st of orderStatuses; track st) {
                  <option [value]="st">{{ st }}</option>
                }
              }
            </select>

            <input
              id="admin-search"
              type="text"
              aria-label="Hľadať klienta, e-mail alebo partnera"
              [value]="searchQuery()"
              (input)="onSearchInput($event)"
              placeholder="Klient, e-mail, partner..."
              class="w-full sm:w-48 rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 sm:py-1.5 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
            />
          </div>
        </div>

        <!-- Active Tab Table -->
        @if (activeTab() === 'inquiries') {
          <div class="overflow-hidden rounded-xl border border-[#E5E0D5] bg-white shadow-xs">
            @if (filteredInquiries().length === 0) {
              <div class="p-10 text-center">
                <mat-icon class="text-slate-400">inbox</mat-icon>
                <h2 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                  Žiadne dopyty pre zvolený filter
                </h2>
                <p class="mt-1 text-xs text-slate-500">
                  Nové dopyty od prihlásených vodičov zo sekcie Odborníci sa tu zobrazia automaticky v reálnom čase.
                </p>
              </div>
            } @else {
              <div class="divide-y divide-[#E5E0D5]">
                @for (inq of filteredInquiries(); track inq.id) {
                  <div class="p-5 transition-colors hover:bg-[#FBF9F5]/60">
                    <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span class="font-mono-tabular font-semibold text-[#0F1D36]">
                            {{ formatDateTime(inq.createdAt) }}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span class="font-semibold text-[#B45309]">{{ urgencyLabel(inq.urgency) }}</span>
                          <span aria-hidden="true">·</span>
                          <span>{{ inq.region }}</span>
                        </div>

                        <div class="text-sm font-semibold text-[#0F1D36]">
                          {{ inq.clientName }}
                          <span class="ml-1.5 font-mono-tabular text-xs font-normal text-slate-600">
                            {{ inq.clientPhone }} · {{ inq.clientEmail }}
                          </span>
                        </div>

                        <div class="text-xs text-slate-700">
                          <strong>Partner:</strong> {{ inq.specialistName }} ({{ inq.category }})
                          <span aria-hidden="true" class="mx-1.5 text-slate-400">·</span>
                          <strong>Kvalifikácia:</strong> {{ inq.caseClassification }}
                        </div>

                        <p class="max-w-3xl text-xs leading-relaxed text-slate-600">
                          {{ inq.message }}
                        </p>
                      </div>

                      <div class="flex flex-col items-start gap-1.5 lg:items-end shrink-0">
                        <label
                          [for]="'inq-status-' + inq.id"
                          class="text-[11px] font-semibold text-slate-500"
                        >
                          Stav spracovania
                        </label>
                        <select
                          [id]="'inq-status-' + inq.id"
                          [value]="inq.status"
                          [disabled]="updatingId() === inq.id"
                          (change)="onUpdateInquiryStatus(inq, $event)"
                          class="rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-1.5 text-xs font-semibold text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none disabled:opacity-60"
                        >
                          @for (st of inquiryStatuses; track st) {
                            <option [value]="st">{{ st }}</option>
                          }
                        </select>
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        } @else {
          <div class="overflow-hidden rounded-xl border border-[#E5E0D5] bg-white shadow-xs">
            @if (filteredOrders().length === 0) {
              <div class="p-10 text-center">
                <mat-icon class="text-slate-400">receipt_long</mat-icon>
                <h2 class="mt-2 font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                  Žiadne objednávky pre zvolený filter
                </h2>
                <p class="mt-1 text-xs text-slate-500">
                  Nové objednávky balíkov Kompletného servisu (49–99 €) sa tu zobrazia okamžite po odoslaní.
                </p>
              </div>
            } @else {
              <div class="divide-y divide-[#E5E0D5]">
                @for (ord of filteredOrders(); track ord.id) {
                  <div class="p-5 transition-colors hover:bg-[#FBF9F5]/60">
                    <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div class="space-y-1.5">
                        <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span class="font-mono-tabular font-semibold text-[#0F1D36]">
                            {{ formatDateTime(ord.createdAt) }}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span class="font-semibold text-[#B45309]">{{ ord.packageName }}</span>
                          <span aria-hidden="true">·</span>
                          <span class="font-mono-tabular font-semibold text-[#166534]">
                            {{ ord.totalPriceEur }} €
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{{ ord.region }}</span>
                        </div>

                        <div class="text-sm font-semibold text-[#0F1D36]">
                          {{ ord.clientName }}
                          <span class="ml-1.5 font-mono-tabular text-xs font-normal text-slate-600">
                            {{ ord.clientPhone }} · {{ ord.clientEmail }}
                          </span>
                        </div>

                        @if (ord.addLawyerAppealReview) {
                          <div class="text-xs font-medium text-[#B45309]">
                            Záujem o kontrolu advokátom (účtuje priamo advokát, nie EB-EU s. r. o.)
                          </div>
                        }

                        @if (ord.caseSummary) {
                          <p class="max-w-3xl text-xs leading-relaxed text-slate-600">
                            {{ ord.caseSummary }}
                          </p>
                        }
                      </div>

                      <div class="flex flex-col items-start gap-1.5 lg:items-end shrink-0">
                        <label
                          [for]="'ord-status-' + ord.id"
                          class="text-[11px] font-semibold text-slate-500"
                        >
                          Stav objednávky
                        </label>
                        <select
                          [id]="'ord-status-' + ord.id"
                          [value]="ord.status"
                          [disabled]="updatingId() === ord.id"
                          (change)="onUpdateOrderStatus(ord, $event)"
                          class="rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-1.5 text-xs font-semibold text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none disabled:opacity-60"
                        >
                          @for (st of orderStatuses; track st) {
                            <option [value]="st">{{ st }}</option>
                          }
                        </select>
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        }
      }
    </div>
  `,
})
export class AdminPage {
  readonly firebase = inject(FirebaseService);
  private readonly caseState = inject(CaseState);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly regions = SLOVAK_REGIONS;
  readonly inquiryStatuses = INQUIRY_STATUS_OPTIONS;
  readonly orderStatuses = ORDER_STATUS_OPTIONS;

  readonly activeTab = signal<'inquiries' | 'orders'>('inquiries');
  readonly selectedRegion = signal<'all' | SlovakRegion>('all');
  readonly selectedStatus = signal<string>('all');
  readonly searchQuery = signal<string>('');
  readonly updatingId = signal<string | null>(null);

  readonly inquiries = signal<PartnerInquiry[]>([]);
  readonly orders = signal<ServicePackageOrder[]>([]);

  private unsubInquiries: Unsubscribe | null = null;
  private unsubOrders: Unsubscribe | null = null;

  readonly pendingInquiriesCount = computed(
    () => this.inquiries().filter((i) => i.status === 'Odoslaný kvalifikovaný dopyt').length
  );

  readonly openOrdersCount = computed(
    () => this.orders().filter((o) => o.status !== 'Dokončená').length
  );

  readonly totalOrdersValueEur = computed(() =>
    this.orders().reduce((acc, o) => acc + (Number(o.totalPriceEur) || 0), 0)
  );

  readonly filteredInquiries = computed(() => {
    const reg = this.selectedRegion();
    const st = this.selectedStatus();
    const q = this.searchQuery().trim().toLowerCase();
    return this.inquiries().filter((item) => {
      if (reg !== 'all' && item.region !== reg) {
        return false;
      }
      if (st !== 'all' && item.status !== st) {
        return false;
      }
      if (q) {
        const hay =
          `${item.clientName} ${item.clientEmail} ${item.clientPhone} ${item.specialistName} ${item.caseClassification} ${item.message}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  });

  readonly filteredOrders = computed(() => {
    const reg = this.selectedRegion();
    const st = this.selectedStatus();
    const q = this.searchQuery().trim().toLowerCase();
    return this.orders().filter((item) => {
      if (reg !== 'all' && item.region !== reg) {
        return false;
      }
      if (st !== 'all' && item.status !== st) {
        return false;
      }
      if (q) {
        const hay =
          `${item.clientName} ${item.clientEmail} ${item.clientPhone} ${item.packageName} ${item.caseSummary}`.toLowerCase();
        if (!hay.includes(q)) {
          return false;
        }
      }
      return true;
    });
  });

  constructor() {
    if (this.isBrowser) {
      void this.firebase.load();
      effect(() => {
        const isAdmin = this.firebase.isAdmin();
        this.detachSubscriptions();
        if (isAdmin) {
          this.unsubInquiries = this.firebase.subscribeAllInquiriesAdmin((items) => {
            this.inquiries.set(items);
          });
          this.unsubOrders = this.firebase.subscribeAllServiceOrdersAdmin((items) => {
            this.orders.set(items);
          });
        } else {
          this.inquiries.set([]);
          this.orders.set([]);
        }
      });

      this.destroyRef.onDestroy(() => {
        this.detachSubscriptions();
      });
    }
  }

  private detachSubscriptions(): void {
    if (this.unsubInquiries) {
      this.unsubInquiries();
      this.unsubInquiries = null;
    }
    if (this.unsubOrders) {
      this.unsubOrders();
      this.unsubOrders = null;
    }
  }

  setTab(tab: 'inquiries' | 'orders'): void {
    this.activeTab.set(tab);
    this.selectedStatus.set('all');
  }

  onRegionChange(event: Event): void {
    this.selectedRegion.set((event.target as HTMLSelectElement).value as 'all' | SlovakRegion);
  }

  onStatusFilterChange(event: Event): void {
    this.selectedStatus.set((event.target as HTMLSelectElement).value);
  }

  onSearchInput(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
  }

  async signIn(): Promise<void> {
    await this.firebase.signInWithGoogle();
  }

  async signOut(): Promise<void> {
    await this.firebase.signOutUser();
    this.caseState.showNotification('Boli ste odhlásený zo správcovského účtu.');
  }

  async onUpdateInquiryStatus(inq: PartnerInquiry, event: Event): Promise<void> {
    const nextStatus = (event.target as HTMLSelectElement).value as InquiryStatus;
    if (nextStatus === inq.status) {
      return;
    }
    this.updatingId.set(inq.id);
    try {
      await this.firebase.updateInquiryStatusAdmin(inq.id, nextStatus);
      this.caseState.showNotification(
        `Stav dopytu od ${inq.clientName} bol aktualizovaný na „${nextStatus}“.`
      );
    } catch {
      // Structured error already handled by FirebaseService
    } finally {
      this.updatingId.set(null);
    }
  }

  async onUpdateOrderStatus(ord: ServicePackageOrder, event: Event): Promise<void> {
    const nextStatus = (event.target as HTMLSelectElement).value as ServiceOrderStatus;
    if (nextStatus === ord.status) {
      return;
    }
    this.updatingId.set(ord.id);
    try {
      await this.firebase.updateServiceOrderStatusAdmin(ord.id, nextStatus);
      this.caseState.showNotification(
        `Stav objednávky od ${ord.clientName} bol aktualizovaný na „${nextStatus}“.`
      );
    } catch {
      // Structured error already handled by FirebaseService
    } finally {
      this.updatingId.set(null);
    }
  }

  exportActiveTabCsv(): void {
    if (!this.isBrowser) {
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    let csv = '';
    let filename = '';

    if (this.activeTab() === 'inquiries') {
      const headers = [
        'ID',
        'Datum',
        'Klient',
        'Telefon',
        'Email',
        'Kraj',
        'Naliehavost',
        'Partner',
        'Kategoria',
        'Kvalifikacia',
        'Stav',
        'Sprava',
      ];
      const rows = this.filteredInquiries().map((i) => [
        i.id,
        this.formatDateTime(i.createdAt),
        i.clientName,
        i.clientPhone,
        i.clientEmail,
        i.region,
        this.urgencyLabel(i.urgency),
        i.specialistName,
        i.category,
        i.caseClassification,
        i.status,
        i.message,
      ]);
      csv = this.buildCsv(headers, rows);
      filename = `zadrzanyvodicak-dopyty-${today}.csv`;
    } else {
      const headers = [
        'ID',
        'Datum',
        'Klient',
        'Telefon',
        'Email',
        'Kraj',
        'Balik',
        'CenaEUR',
        'ZaujemOAdvokata',
        'Stav',
        'Poznamka',
      ];
      const rows = this.filteredOrders().map((o) => [
        o.id,
        this.formatDateTime(o.createdAt),
        o.clientName,
        o.clientPhone,
        o.clientEmail,
        o.region,
        o.packageName,
        String(o.totalPriceEur),
        o.addLawyerAppealReview ? 'Ano' : 'Nie',
        o.status,
        o.caseSummary,
      ]);
      csv = this.buildCsv(headers, rows);
      filename = `zadrzanyvodicak-objednavky-${today}.csv`;
    }

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
    this.caseState.showNotification(`CSV export (${filename}) bol stiahnutý.`);
  }

  urgencyLabel(urgency: PartnerInquiry['urgency']): string {
    if (urgency === 'criminal_defense') {
      return 'Trestné konanie (§ 289 TZ)';
    }
    if (urgency === 'urgent_48h') {
      return 'Urgentné (lehota na overenie)';
    }
    return 'Štandardný dopyt';
  }

  formatDateTime(iso: string): string {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) {
      return iso;
    }
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day} ${hh}:${mm}`;
  }

  private buildCsv(headers: string[], rows: string[][]): string {
    const escapeCell = (val: string): string => {
      const safe = String(val ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ');
      return `"${safe}"`;
    };
    return [headers.map(escapeCell).join(';'), ...rows.map((r) => r.map(escapeCell).join(';'))].join(
      '\n'
    );
  }
}
