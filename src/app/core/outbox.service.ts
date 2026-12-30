import { isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { PartnerInquiry, ServicePackageOrder } from './legal-data';
import { buildSubmissionMail, SubmissionKind, SUBMISSION_RECIPIENT } from './submission-mail';

export type DeliveryState = 'sending' | 'sent' | 'failed';
export type SubmissionRecord = PartnerInquiry | ServicePackageOrder;

const STORAGE_KEY = 'zadrzanyvodicak_outbox_v1';

export function submissionKind(record: SubmissionRecord): SubmissionKind {
  return 'packageId' in record ? 'objednavka' : 'dopyt';
}

/** Posiela dopyty a objednávky prevádzkovateľovi. „sent“ znamená potvrdenie zo servera. */
@Injectable({ providedIn: 'root' })
export class OutboxService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly deliveries = signal<Readonly<Record<string, DeliveryState>>>(this.load());

  async send(record: SubmissionRecord, trap = ''): Promise<boolean> {
    if (!this.isBrowser || this.deliveries()[record.id] === 'sending') return false;
    this.set(record.id, 'sending');
    let ok = false;
    try {
      const response = await fetch('/api/dopyt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: submissionKind(record), data: record, trap }),
        signal: AbortSignal.timeout(25_000),
      });
      // Samotný stav 200 nestačí: bez servera by stránka mohla dostať index.html.
      ok = response.ok && (await response.json())?.ok === true;
    } catch {
      ok = false;
    }
    this.set(record.id, ok ? 'sent' : 'failed');
    return ok;
  }

  /** Vyplnená správa pre vlastný e-mail vodiča, keď server neodpovie. */
  mailtoHref(record: SubmissionRecord): string {
    const mail = buildSubmissionMail(submissionKind(record), record);
    const subject = mail?.subject ?? 'Dopyt z portálu pre vodičov';
    return `mailto:${SUBMISSION_RECIPIENT}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mail?.text ?? '')}`;
  }

  clear(): void {
    this.deliveries.set({});
    if (this.isBrowser) localStorage.removeItem(STORAGE_KEY);
  }

  private set(id: string, state: DeliveryState): void {
    this.deliveries.update((all) => ({ ...all, [id]: state }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.deliveries()));
    } catch {
      // Plné alebo vypnuté úložisko nesmie zablokovať odoslanie.
    }
  }

  private load(): Record<string, DeliveryState> {
    if (!this.isBrowser) return {};
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, DeliveryState>;
      // Odosielanie prerušené zatvorením stránky nemá potvrdenie, preto ho nevydávame za odoslané.
      return Object.fromEntries(
        Object.entries(saved ?? {}).map(([id, state]) => [id, state === 'sent' ? 'sent' : 'failed']),
      );
    } catch {
      return {};
    }
  }
}
