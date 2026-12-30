import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CaseState } from '../core/case-state';
import { OutboxService, submissionKind, SubmissionRecord } from '../core/outbox.service';

@Component({
  selector: 'app-delivery-status',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="status" class="text-xs leading-relaxed">
      @if (progress()) {
        <span class="font-semibold text-[#166534]">{{ progress() }}</span>
      } @else {
      @switch (state()) {
        @case ('sending') {
          <span class="text-slate-600">Odosielame…</span>
        }
        @case ('sent') {
          <span class="font-semibold text-[#166534]">
            {{ isOrder() ? 'Odoslané. Ozveme sa vám s potvrdením. Zatiaľ nič neplatíte.' : 'Odoslané. Dopyt sme dostali a ozveme sa vám.' }}
          </span>
        }
        @case ('failed') {
          <div class="rounded-lg border border-[#991B1B]/30 bg-red-50 p-3 text-[#991B1B]">
            <div class="font-semibold">{{ isOrder() ? 'Objednávku sa nepodarilo odoslať, zatiaľ sme ju nedostali.' : 'Dopyt sa nepodarilo odoslať, zatiaľ sme ho nedostali.' }}</div>
            <div class="mt-2 flex flex-wrap gap-2">
              <a [href]="mailto()" class="rounded-md bg-[#0F1D36] px-3 py-2 font-semibold text-white">Poslať z môjho e-mailu</a>
              <button type="button" (click)="caseState.resend(record())" class="rounded-md border border-[#0F1D36]/30 bg-white px-3 py-2 font-semibold text-[#0F1D36]">Skúsiť znova</button>
            </div>
          </div>
        }
        @default {
          <span class="text-slate-500">{{ record().uid ? 'Uložené vo vašom účte' : 'Uložené iba v tomto zariadení' }}</span>
        }
      }
      }
    </div>
  `,
})
export class DeliveryStatus {
  readonly caseState = inject(CaseState);
  private readonly outbox = inject(OutboxService);
  readonly record = input.required<SubmissionRecord>();
  readonly isOrder = computed(() => submissionKind(this.record()) === 'objednavka');
  readonly state = computed(() => this.outbox.deliveries()[this.record().id]);
  /** Stav, ktorý už zmenil prevádzkovateľ, má prednosť pred stavom odoslania. */
  readonly progress = computed(() => {
    const { uid, status } = this.record();
    return uid && status !== 'Odoslaný kvalifikovaný dopyt' && status !== 'Evidovaná objednávka' ? status : null;
  });
  readonly mailto = computed(() => this.outbox.mailtoHref(this.record()));
}
