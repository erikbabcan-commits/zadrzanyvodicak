import {
  ChangeDetectionStrategy,
  Component,
  inject,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { CaseState, formatCaseDate } from '../core/case-state';
import { PwaService } from '../core/pwa.service';
import { SavedDocument } from '../core/legal-data';
import { DeliveryStatus } from '../shared/delivery-status';
import { LoadingSpinner } from '../shared/loading-spinner';

@Component({
  selector: 'app-my-case',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, MatIconModule, LoadingSpinner, DeliveryStatus],
  template: `
    <div class="screen-dvh mx-auto max-w-[1200px] px-4 py-6 sm:px-6 sm:py-10 lg:py-12 space-y-8 sm:space-y-10">
      <!-- Page Header & Privacy Controls -->
      <div class="flex flex-col justify-between gap-4 border-b border-[#E5E0D5] pb-6 lg:flex-row lg:items-end">
        <div>
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
            @if (caseState.hasUnsentChanges()) {
              <span>Niektoré zmeny sú zatiaľ iba v tomto zariadení</span>
            } @else if (caseState.isCloudSynced()) {
              <span class="font-semibold text-[#166534]">Zálohované pod vaším Google účtom</span>
            } @else {
              <span>Uložené len v tomto zariadení (bez registrácie)</span>
            }
          </div>
          <h1 class="mt-2 font-serif-editorial text-2xl sm:text-3xl font-semibold text-[#0F1D36] lg:text-4xl">
            Môj prípad — časová os, dokumenty, pripomienky a dopyty
          </h1>
          <p class="mt-2 max-w-2xl text-sm text-slate-600">
            @if (caseState.isCloudSynced()) {
              Váš prípad, uložené podania aj odoslané dopyty máte bezpečne uložené pod vaším Google účtom s prístupom z každého zariadenia.
            } @else {
              Údaje o vašom prípade sú zatiaľ uložené len v tomto zariadení. Prihlásením cez Google ich jedným kliknutím zálohujete do svojho účtu.
            }
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            (click)="downloadJsonBackup()"
            class="inline-flex items-center gap-1.5 rounded-lg border border-[#0F1D36]/60 bg-white px-3.5 py-2 text-xs font-semibold text-[#0F1D36] transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0"
          >
            <mat-icon class="text-[16px]">download</mat-icon>
            <span>Stiahnuť zálohu prípadu</span>
          </button>

          <button
            type="button"
            (click)="toggleImportPanel()"
            class="inline-flex items-center gap-1.5 rounded-lg border border-[#0F1D36]/60 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-stone-100 whitespace-nowrap shrink-0"
          >
            <mat-icon class="text-[16px]">upload</mat-icon>
            <span>Obnoviť zo zálohy</span>
          </button>

          @if (!confirmingClear()) {
            <button
              type="button"
              (click)="confirmingClear.set(true)"
              class="inline-flex items-center gap-1.5 rounded-lg border border-[#991B1B] bg-white px-3.5 py-2 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-red-50 whitespace-nowrap shrink-0"
            >
              <mat-icon class="text-[16px]">delete_outline</mat-icon>
              <span>Vymazať lokálne dáta</span>
            </button>
          } @else {
            <div class="flex items-center gap-1.5 rounded-lg border border-[#991B1B] bg-red-50 px-2.5 py-1.5">
              <span class="text-xs font-semibold text-[#991B1B]">Naozaj vymazať?</span>
              <button
                type="button"
                (click)="executeClearAll()"
                class="rounded bg-[#991B1B] px-2.5 py-1 text-xs font-semibold text-white"
              >
                Áno, vymazať
              </button>
              <button
                type="button"
                (click)="confirmingClear.set(false)"
                class="rounded bg-white px-2 py-1 text-xs text-slate-600"
              >
                Zrušiť
              </button>
            </div>
          }
        </div>
      </div>

      <!-- Google Account & Cloud Sync Panel -->
      <div class="rounded-xl border border-[#E5E0D5] bg-white p-5 shadow-xs">
        @if (caseState.firebase.isAuthenticated()) {
          <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div class="flex items-start gap-3.5">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F1D36] text-white shrink-0">
                <mat-icon class="text-[20px]">cloud_done</mat-icon>
              </div>
              <div>
                <div class="flex flex-wrap items-center gap-2 text-xs">
                  <span class="font-semibold text-[#166534]">
                    @if (caseState.cloudSyncing()) {
                      <app-loading-spinner
                        variant="inline"
                        size="sm"
                        label="Ukladám do vášho účtu..."
                      />
                    } @else if (caseState.hasUnsentChanges()) {
                      Čaká na uloženie do účtu
                    } @else {
                      Zálohované v Google účte
                    }
                  </span>
                  <span aria-hidden="true" class="text-slate-400">·</span>
                  <span class="text-slate-500">Súkromný prístup len pre váš účet</span>
                </div>
                <div class="mt-0.5 text-sm font-semibold text-[#0F1D36]">
                  {{ caseState.firebase.currentUser()?.displayName || 'Prihlásený vodič' }}
                  <span class="ml-1 font-normal text-xs text-slate-500">
                    ({{ caseState.firebase.currentUser()?.email }})
                  </span>
                </div>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-2.5">
              @if (caseState.firebase.isAdmin()) {
                <a
                  routerLink="/admin"
                  class="inline-flex items-center gap-1.5 rounded-lg bg-[#B45309] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#92400E] whitespace-nowrap shrink-0"
                >
                  <mat-icon class="text-[16px]">admin_panel_settings</mat-icon>
                  <span>Administrácia dopytov</span>
                </a>
              }

              <button
                type="button"
                (click)="signOut()"
                [disabled]="caseState.firebase.authLoading()"
                class="inline-flex items-center gap-1.5 rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3.5 py-2 text-xs font-semibold text-[#0F1D36] transition-colors hover:bg-stone-100 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <mat-icon class="text-[16px]">logout</mat-icon>
                <span>Odhlásiť sa</span>
              </button>
            </div>
          </div>
        } @else {
          <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div class="flex items-start gap-3.5">
              <div class="flex h-10 w-10 items-center justify-center rounded-lg border border-[#E5E0D5] bg-[#FBF9F5] text-[#0F1D36] shrink-0">
                <mat-icon class="text-[20px]">cloud_sync</mat-icon>
              </div>
              <div>
                <div class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                  Prepojenie s Google účtom
                </div>
                <h2 class="mt-0.5 font-serif-editorial text-lg font-semibold text-[#0F1D36]">
                  Uložte si prípad a majte ho dostupný na každom zariadení
                </h2>
                <p class="mt-0.5 max-w-2xl text-xs leading-relaxed text-slate-600">
                  Údaje sú zatiaľ uložené len v tomto zariadení. Po prihlásení cez Google automaticky prenesieme vaše výpočty, uložené žiadosti aj dopyty do vášho účtu.
                </p>
              </div>
            </div>

            <button
              type="button"
              (click)="signInWithGoogle()"
              [disabled]="caseState.firebase.authLoading()"
              class="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F1D36] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#182B4D] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              @if (caseState.firebase.authLoading()) {
                <app-loading-spinner
                  variant="inline"
                  size="sm"
                  tone="light"
                  label="Pripájam účet Google..."
                />
              } @else {
                <mat-icon class="text-[17px]">login</mat-icon>
                <span>Prihlásiť sa cez Google</span>
              }
            </button>
          </div>
        }

        @if (caseState.firebase.authError() || caseState.firebase.syncError()) {
          <div class="mt-4 flex items-start justify-between gap-3 rounded-lg border border-[#991B1B]/30 bg-red-50 px-3.5 py-2.5 text-xs text-[#991B1B]">
            <span>{{ caseState.firebase.authError() || caseState.firebase.syncError() }}</span>
            <button
              type="button"
              (click)="caseState.firebase.clearErrors()"
              class="font-semibold underline shrink-0"
            >
              Zavrieť
            </button>
          </div>
        }
      </div>

      <!-- PWA Quick Install Card (Hidden automatically when already running in standalone mode) -->
      @if (!pwa.isStandalone()) {
        <div class="flex flex-col justify-between gap-4 rounded-xl border border-[#E5E0D5] bg-[#FBF9F5] p-4 sm:flex-row sm:items-center sm:px-5">
          <div class="flex items-center gap-3.5">
            <img
              src="/brand/logo-mark.svg"
              alt="Ikona Vodičák SK"
              width="40"
              height="40"
              class="h-10 w-10 rounded-full shrink-0"
            />
            <div>
              <div class="text-sm font-semibold text-[#0F1D36]">
                Majte Môj prípad a termíny priamo na ploche mobilu
              </div>
              <p class="text-xs text-slate-600">
                Funguje aj bez internetu — okamžitý prístup ku kalkulačke lehôt, uloženým žiadostiam a zoznamu úloh.
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="installPwa()"
            class="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#0F1D36]/60 bg-white px-4 py-2 text-xs font-semibold text-[#0F1D36] transition-colors hover:bg-[#0F1D36] hover:text-white whitespace-nowrap shrink-0"
          >
            <mat-icon class="text-[16px]">install_mobile</mat-icon>
            <span>Nainštalovať aplikáciu</span>
          </button>
        </div>
      }

      <!-- Optional JSON Restore Panel -->
      @if (showImportPanel()) {
        <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
          <div class="flex items-center justify-between">
            <h2 class="font-serif-editorial text-lg font-semibold text-[#0F1D36]">
              Obnoviť prípad zo zálohy
            </h2>
            <button
              type="button"
              (click)="showImportPanel.set(false)"
              class="text-xs text-slate-500 hover:text-[#0F1D36]"
            >
              Zavrieť
            </button>
          </div>
          <textarea
            id="case-import-json"
            rows="4"
            [value]="importJsonText()"
            (input)="onImportTextChange($event)"
            placeholder="Sem vložte obsah predtým stiahnutého súboru zadrzanyvodicak-pripad.json..."
            class="mt-3 w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] p-3 font-mono-tabular text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
          ></textarea>
          @if (importError()) {
            <p class="mt-1 text-xs text-[#991B1B]">{{ importError() }}</p>
          }
          <div class="mt-3 flex justify-end">
            <button
              type="button"
              (click)="applyJsonImport()"
              class="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1D36] px-4 py-2 text-xs font-semibold text-white"
            >
              <mat-icon class="text-[16px]">restore</mat-icon>
              <span>Načítať zálohu prípadu</span>
            </button>
          </div>
        </div>
      }

      <section id="dalsi-krok" class="rounded-xl border border-[#E5E0D5] bg-white p-5 sm:p-6" aria-labelledby="next-action-title">
        <h2 id="next-action-title" class="font-serif-editorial text-2xl font-semibold text-[#0F1D36]">Čo mám urobiť teraz?</h2>
        @if (!caseState.hasConfirmedCalculation()) {
          <p class="mt-2 text-sm text-slate-700">Zatiaľ nemáte uložený výpočet. Vyplňte kalkulačku a potvrďte svoj prípad.</p>
          <a routerLink="/kalkulacka" class="mt-1 inline-flex items-center font-semibold text-[#B45309] underline">Otvoriť sprievodcu</a>
        } @else if (caseState.nextAction(); as action) {
          <p class="mt-3 text-xs font-semibold uppercase text-[#B45309]">{{ action.kind === 'reminder' ? 'Vaša pripomienka' : 'Odporúčaný krok' }}</p>
          <h3 class="mt-1 text-lg font-semibold text-[#0F1D36]">{{ action.title }}</h3>
          <p class="mt-1 text-sm text-slate-700">{{ formatDate(action.dueDate) }} · {{ action.kind === 'step' ? 'Dátum a povinnosť overte podľa rozhodnutia alebo u príslušného orgánu.' : 'Vami zadaný termín.' }}</p>
          <p class="mt-2 text-sm text-slate-600">{{ action.description }}</p>
          <div class="mt-4 flex flex-wrap gap-4">
            <button type="button" (click)="completeNextAction(action.kind, action.id)" class="rounded-lg bg-[#0F1D36] px-4 py-2 text-sm font-semibold text-white">Označiť za splnené</button>
            @if (action.actionLink && action.actionLabel) { <a [routerLink]="action.actionLink" class="inline-flex items-center self-center text-sm font-semibold text-[#B45309] underline">{{ action.actionLabel }}</a> }
          </div>
        } @else {
          <p class="mt-2 text-sm text-slate-700">Všetky zaznamenané kroky a pripomienky sú splnené. Ďalší postup si overte podľa svojho rozhodnutia.</p>
        }
      </section>

      <!-- Summary Status Strip -->
      @if (caseState.hasConfirmedCalculation()) {
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
          <div class="text-xs text-slate-500">Aktuálna kvalifikácia prípadu</div>
          <div class="mt-1 text-sm font-semibold text-[#0F1D36] leading-snug">
            {{ caseState.lastResult().classificationTitle }}
          </div>
          <div class="mt-2 text-xs text-slate-500">
            Kraj: {{ caseState.activeInput().region }}
          </div>
        </div>

        <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
          <div class="text-xs text-slate-500">Kľúčové lehoty</div>
          <div class="mt-1 text-sm font-semibold text-[#B45309]">Overte podľa dokumentov a rozhodnutia</div>
          <div class="mt-1 text-xs text-slate-600">Dátum polovice zákazu nemožno spoľahlivo určiť len zo zadržania preukazu.</div>
        </div>

        <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
          <div class="text-xs text-slate-500">Priebeh časovej osi</div>
          <div class="mt-1 font-mono-tabular text-2xl font-semibold text-[#166534]">
            {{ caseState.completedTimelineCount() }} / {{ caseState.timeline().length }}
          </div>
          <div class="mt-1 text-xs text-slate-500">označených krokov</div>
        </div>

        <div class="rounded-xl border border-[#E5E0D5] bg-white p-5">
          <div class="text-xs text-slate-500">Uložené podania a dopyty</div>
          <div class="mt-1 font-mono-tabular text-2xl font-semibold text-[#0F1D36]">
            {{ caseState.savedDocuments().length }} dok. · {{ caseState.inquiries().length + caseState.serviceOrders().length }} obj.
          </div>
          <div class="mt-1 text-xs">
            <a routerLink="/kalkulacka" class="inline-flex items-center font-semibold text-[#B45309] hover:text-[#92400E]">
              Upraviť parametre prípadu →
            </a>
          </div>
        </div>
      </div>

      }
      <!-- Main Grid: Left 7 Cols Timeline + Right 5 Cols Reminders, Documents & Orders -->
      <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <!-- Left 7 Cols: Interactive Timeline -->
        <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs lg:col-span-7">
          <div class="flex items-center justify-between border-b border-[#E5E0D5] pb-4">
            <div>
              <span class="text-xs font-semibold uppercase tracking-wider text-[#B45309]">
                Harmonogram krokov
              </span>
              <h2 class="mt-0.5 font-serif-editorial text-2xl font-semibold text-[#0F1D36]">
                Časová os vášho prípadu
              </h2>
            </div>
            <span class="font-mono-tabular text-xs text-slate-500">
              Dátum zadržania: {{ caseState.activeInput().retentionDate }}
            </span>
          </div>

          <div class="mt-6 space-y-4">
            @if (!caseState.hasConfirmedCalculation()) { <p class="text-sm text-slate-600">Časovú os zobrazíme po potvrdení výpočtu.</p> }
            @for (step of (caseState.hasConfirmedCalculation() ? caseState.timeline() : []); track step.id) {
              <div
                class="rounded-xl border p-5 transition-colors"
                [class.border-[#166534]/40]="step.status === 'done'"
                [class.bg-[#FBF9F5]]="step.status === 'done'"
                [class.border-[#B45309]]="step.status === 'urgent'"
                [class.border-[#E5E0D5]]="step.status === 'pending'"
              >
                <div class="flex items-start justify-between gap-4">
                  <div class="flex items-start gap-3.5">
                    <button
                      type="button"
                      (click)="caseState.toggleTimelineStep(step.id)"
                      aria-label="Označiť míľnik ako splnený"
                      class="mt-0.5 flex h-6 w-6 items-center justify-center rounded border shrink-0"
                      [class.border-[#166534]]="step.status === 'done'"
                      [class.bg-[#166534]]="step.status === 'done'"
                      [class.text-white]="step.status === 'done'"
                      [class.border-[#0F1D36]/60]="step.status !== 'done'"
                      [class.bg-white]="step.status !== 'done'"
                    >
                      @if (step.status === 'done') {
                        <mat-icon class="text-[16px]">check</mat-icon>
                      }
                    </button>

                    <div>
                      <div class="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span class="font-mono-tabular font-semibold text-[#0F1D36]">
                          Krok 0{{ step.order }} · Orientačný termín: {{ formatDate(step.dueDate) }}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{{ step.legalBasis }}</span>
                      </div>

                      <h3
                        class="mt-1 font-serif-editorial text-lg font-semibold text-[#0F1D36]"
                        [class.line-through]="step.status === 'done'"
                      >
                        {{ step.title }}
                      </h3>

                      <p class="mt-1 text-xs leading-relaxed text-slate-600">
                        {{ step.description }}
                      </p>

                      @if (step.actionLink && step.actionLabel) {
                        <div class="mt-3">
                          <a
                            [routerLink]="step.actionLink"
                            class="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] hover:text-[#92400E]"
                          >
                            <span>{{ step.actionLabel }}</span>
                            <mat-icon class="text-[15px]">arrow_forward</mat-icon>
                          </a>
                        </div>
                      }
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Right 5 Cols: Reminders, Saved Documents, Inquiries & Orders -->
        <div class="space-y-6 lg:col-span-5">
          <!-- Reminders Card -->
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs">
            <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">
              Moje pripomienky a termíny
            </h2>
            <p class="mt-0.5 text-xs text-slate-500">
              Poznačte si termín u dopravného psychológa, odber krvi alebo koniec lehoty na odvolanie.
            </p>

            <form [formGroup]="reminderForm" (ngSubmit)="addReminder()" class="mt-4 space-y-2.5">
              <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <input
                  id="reminder-title"
                  aria-label="Názov úlohy"
                  type="text"
                  formControlName="title"
                  placeholder="Názov úlohy..."
                  class="rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] sm:col-span-2 focus:border-[#0F1D36] focus:outline-none"
                />
                <input
                  id="reminder-due-date"
                  aria-label="Termín úlohy"
                  type="date"
                  formControlName="dueDate"
                  class="rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-2.5 py-2 font-mono-tabular text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
              </div>
              <div class="flex gap-2">
                <input
                  id="reminder-note"
                  aria-label="Poznámka k úlohe"
                  type="text"
                  formControlName="note"
                  placeholder="Poznámka (napr. priniesť kolok / doklad o zaplatení)"
                  class="w-full rounded-lg border border-[#0F1D36]/60 bg-[#FBF9F5] px-3 py-2 text-xs text-[#0F1D36] focus:border-[#0F1D36] focus:outline-none"
                />
                <button
                  type="submit"
                  class="inline-flex items-center gap-1 rounded-lg bg-[#0F1D36] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#182B4D] whitespace-nowrap shrink-0"
                >
                  <mat-icon class="text-[16px]">add</mat-icon>
                  <span>Pridať</span>
                </button>
              </div>
            </form>

            <div class="mt-4 divide-y divide-[#E5E0D5]">
              @for (rem of caseState.reminders(); track rem.id) {
                <div class="flex items-start justify-between gap-3 py-3">
                  <label class="flex cursor-pointer items-start gap-2.5 text-xs">
                    <input
                      [id]="'reminder-done-' + rem.id"
                      type="checkbox"
                      [checked]="rem.completed"
                      (change)="caseState.toggleReminder(rem.id)"
                      class="mt-0.5 rounded accent-[#166534]"
                    />
                    <div>
                      <div
                        class="font-semibold text-[#0F1D36]"
                        [class.line-through]="rem.completed"
                      >
                        {{ rem.title }}
                      </div>
                      <div class="font-mono-tabular text-[11px] text-slate-500">
                        Termín: {{ formatDate(rem.dueDate) }}
                        @if (rem.note) {
                          · {{ rem.note }}
                        }
                      </div>
                    </div>
                  </label>
                  <button
                    type="button"
                    (click)="caseState.deleteReminder(rem.id)"
                    aria-label="Odstrániť pripomienku"
                    class="text-slate-600 hover:text-[#991B1B]"
                  >
                    <mat-icon class="text-[16px]">close</mat-icon>
                  </button>
                </div>
              }
            </div>
          </div>

          <!-- Saved Documents Archive -->
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs">
            <div class="flex items-center justify-between">
              <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">
                Uložené dokumenty ({{ caseState.savedDocuments().length }})
              </h2>
              <a
                routerLink="/dokumenty"
                class="inline-flex items-center shrink-0 text-xs font-semibold text-[#B45309] hover:text-[#92400E]"
              >
                + Nové podanie
              </a>
            </div>

            @if (caseState.savedDocuments().length === 0) {
              <p class="mt-3 text-xs text-slate-500">
                Zatiaľ nemáte uložené žiadne vygenerované žiadosti ani odvolania.
              </p>
            } @else {
              <div class="mt-4 divide-y divide-[#E5E0D5]">
                @for (doc of caseState.savedDocuments(); track doc.id) {
                  <div class="py-3">
                    <div class="flex items-start justify-between gap-2">
                      <div>
                        <div class="text-xs font-semibold text-[#0F1D36]">{{ doc.title }}</div>
                        <div class="mt-0.5 text-[11px] text-slate-500">
                          Spis. zn.: <span class="font-mono-tabular">{{ doc.formValues.caseNumber }}</span>
                          · {{ doc.priceEur }} €
                          @if (doc.lawyerReviewRequested) {
                            · <span class="text-[#B45309] font-semibold">Záujem o kontrolu advokátom</span>
                          }
                        </div>
                      </div>
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          (click)="reopenDocument(doc)"
                          class="rounded border border-[#0F1D36]/60 px-2.5 py-1 text-xs font-semibold text-[#0F1D36] hover:bg-stone-100"
                        >
                          Otvoriť
                        </button>
                        <button
                          type="button"
                          (click)="caseState.deleteSavedDocument(doc.id)"
                          aria-label="Odstrániť dokument"
                          class="text-slate-600 hover:text-[#991B1B]"
                        >
                          <mat-icon class="text-[16px]">delete_outline</mat-icon>
                        </button>
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Inquiries & Service Orders Archive -->
          <div class="rounded-xl border border-[#E5E0D5] bg-white p-6 shadow-xs">
            <h2 class="font-serif-editorial text-xl font-semibold text-[#0F1D36]">
              Dopyty a objednávky
            </h2>

            @if (caseState.inquiries().length === 0 && caseState.serviceOrders().length === 0) {
              <p class="mt-3 text-xs text-slate-500">
                Zatiaľ ste neodoslali žiadny dopyt odborníkovi ani objednávku asistencie.
              </p>
            } @else {
              <div class="mt-4 divide-y divide-[#E5E0D5] text-xs">
                @for (ord of caseState.serviceOrders(); track ord.id) {
                  <div class="py-3">
                    <div class="flex items-center justify-between font-semibold text-[#0F1D36]">
                      <span>{{ ord.packageName }}</span>
                      <span class="font-mono-tabular text-[#B45309]">{{ ord.totalPriceEur }} €</span>
                    </div>
                    <div class="mt-0.5 text-slate-500">
                      {{ ord.clientName }} · {{ ord.region }}
                    </div>
                    <app-delivery-status class="mt-1 block" [record]="ord" />
                  </div>
                }

                @for (inq of caseState.inquiries(); track inq.id) {
                  <div class="py-3">
                    <div class="font-semibold text-[#0F1D36]">
                      Dopyt: {{ inq.specialistName }}
                    </div>
                    <div class="mt-0.5 text-slate-500">
                      {{ inq.region }}
                    </div>
                    <app-delivery-status class="mt-1 block" [record]="inq" />
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MyCasePage {
  readonly formatDate = formatCaseDate;
  completeNextAction(kind: 'step' | 'reminder', id: string): void {
    if (kind === 'step') this.caseState.toggleTimelineStep(id);
    else this.caseState.toggleReminder(id);
  }
  readonly caseState = inject(CaseState);
  readonly pwa = inject(PwaService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly isBrowser = isPlatformBrowser(this.platformId);

  readonly confirmingClear = signal<boolean>(false);
  readonly showImportPanel = signal<boolean>(false);
  readonly importJsonText = signal<string>('');
  readonly importError = signal<string | null>(null);

  readonly reminderForm = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    dueDate: new FormControl(new Date().toISOString().slice(0, 10), {
      nonNullable: true,
      validators: [Validators.required],
    }),
    note: new FormControl('', { nonNullable: true }),
  });

  addReminder(): void {
    if (this.reminderForm.invalid) {
      return;
    }
    const raw = this.reminderForm.getRawValue();
    this.caseState.addReminder(raw.title, raw.dueDate, raw.note);
    this.reminderForm.patchValue({
      title: '',
      note: '',
    });
  }

  reopenDocument(doc: SavedDocument): void {
    this.caseState.preselectedTemplateId.set(doc.templateId);
    this.caseState.editingDocument.set(doc);
    this.router.navigate(['/dokumenty']);
  }

  downloadJsonBackup(): void {
    if (!this.isBrowser) {
      return;
    }
    const json = this.caseState.exportCaseJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `zadrzanyvodicak-pripad-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    this.caseState.showNotification('Záloha prípadu bola stiahnutá do vášho zariadenia.');
  }

  toggleImportPanel(): void {
    this.showImportPanel.update((v) => !v);
    this.importError.set(null);
  }

  onImportTextChange(event: Event): void {
    this.importJsonText.set((event.target as HTMLTextAreaElement).value);
  }

  applyJsonImport(): void {
    const ok = this.caseState.importCaseJson(this.importJsonText());
    if (!ok) {
      this.importError.set('Súbor zálohy sa nepodarilo načítať. Skontrolujte prosím vložený obsah.');
      return;
    }
    this.importError.set(null);
    this.showImportPanel.set(false);
    this.importJsonText.set('');
  }

  executeClearAll(): void {
    this.caseState.clearAllLocalData();
    this.confirmingClear.set(false);
  }

  async signInWithGoogle(): Promise<void> {
    await this.caseState.firebase.signInWithGoogle();
  }

  async signOut(): Promise<void> {
    await this.caseState.firebase.signOutUser();
    this.caseState.showNotification('Boli ste odhlásený z Google účtu. Môžete ďalej pracovať v lokálnom režime.');
  }

  async installPwa(): Promise<void> {
    const outcome = await this.pwa.promptInstall();
    if (outcome === 'accepted') {
      this.caseState.showNotification('Aplikácia Vodičák SK bola pridaná na vašu plochu.');
    } else if (outcome === 'unavailable') {
      this.pwa.openIosGuide();
    }
  }
}
