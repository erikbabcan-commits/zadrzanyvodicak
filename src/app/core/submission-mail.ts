import {
  PartnerInquiry,
  SLOVAK_REGIONS,
  ServicePackageOrder,
  SpecialistCategory,
  SPECIALIST_CATEGORY_LABELS,
} from './legal-data.js';

/**
 * Spoločné pravidlá a text správy pre prehliadač aj pre serverovú funkciu `api/dopyt.ts`.
 * Limity dĺžok zodpovedajú `firestore.rules`.
 */
export const SUBMISSION_RECIPIENT = 'support@vorkei.com';

export const INQUIRY_CONSENT_TEXT =
  'Súhlasím, aby EB-EU s. r. o. odovzdala môj kontakt a popis prípadu odborníkovi, ktorého hľadám.';

/** Miesto v správe (max. 2000 znakov) ostáva na záznam o súhlase. */
export const INQUIRY_MESSAGE_MAX = 1800;

export const EMAIL_PATTERN = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[A-Za-z]{2,}$/;

const URGENCY_LABELS: Record<PartnerInquiry['urgency'], string> = {
  urgent_48h: 'Naliehavé – preveriť lehotu na opravný prostriedok',
  criminal_defense: 'Možné trestné konanie',
  standard: 'Bežné – žiadosť, psychotesty alebo lekársky posudok',
};

const PACKAGES: Record<ServicePackageOrder['packageId'], string> = {
  basic_49: 'Balík Štandardný sprievodca (49 €)',
  complete_99: 'Balík Kompletný servis (99 €)',
};

export type SubmissionKind = 'dopyt' | 'objednavka';

export interface SubmissionMail {
  subject: string;
  text: string;
  replyTo: string;
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('sk-SK', { timeZone: 'Europe/Bratislava' });
}

export function withInquiryConsent(message: string, consentedAt: string): string {
  return `${message.trim().slice(0, INQUIRY_MESSAGE_MAX)}\n\nSúhlas udelený ${formatDateTime(consentedAt)}: ${INQUIRY_CONSENT_TEXT}`;
}

/** Jednoriadkový text bez riadiacich znakov, aby sa nedali podvrhnúť hlavičky e-mailu. */
function line(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  // eslint-disable-next-line no-control-regex
  return text && text.length <= max && !/[\u0000-\u001f\u007f\u2028\u2029]/.test(text) ? text : null;
}

function multiline(value: unknown, max: number): string | null {
  return typeof value === 'string' && value.length <= max ? value.trim() : null;
}

function hasKey<T extends string>(record: Record<T, string>, key: unknown): key is T {
  return typeof key === 'string' && Object.hasOwn(record, key);
}

/** Vráti hotovú správu, alebo `null`, ak údaje nie sú úplné a platné. */
export function buildSubmissionMail(kind: unknown, data: unknown): SubmissionMail | null {
  if (typeof data !== 'object' || data === null) return null;
  const raw = data as Record<string, unknown>;

  const id = line(raw['id'], 64);
  const name = line(raw['clientName'], 120);
  const phone = line(raw['clientPhone'], 40);
  const email = line(raw['clientEmail'], 160);
  const region = SLOVAK_REGIONS.find((item) => item === raw['region']);
  if (!id || !name || !phone || !email || !EMAIL_PATTERN.test(email) || !region) return null;

  const contact = [`Meno: ${name}`, `Telefón: ${phone}`, `E-mail: ${email}`, `Kraj: ${region}`];
  const footer = ['', `Číslo: ${id}`, 'Na túto správu môžete odpovedať, odpoveď príde priamo vodičovi.'];

  if (kind === 'dopyt') {
    const specialist = line(raw['specialistName'], 160);
    const classification = line(raw['caseClassification'], 240);
    const message = multiline(raw['message'], 2000);
    if (
      !specialist || !classification || !message ||
      !message.includes(INQUIRY_CONSENT_TEXT) ||
      !hasKey<SpecialistCategory>(SPECIALIST_CATEGORY_LABELS, raw['category']) ||
      !hasKey<PartnerInquiry['urgency']>(URGENCY_LABELS, raw['urgency'])
    ) return null;
    return {
      subject: `Dopyt: ${specialist}`,
      replyTo: email,
      text: [
        `Hľadá: ${specialist}`,
        `Odbor: ${SPECIALIST_CATEGORY_LABELS[raw['category']]}`,
        `Naliehavosť: ${URGENCY_LABELS[raw['urgency']]}`,
        `Prípad: ${classification}`,
        '', ...contact,
        '', message,
        ...footer,
      ].join('\n'),
    };
  }

  if (kind === 'objednavka') {
    const summary = multiline(raw['caseSummary'], 2000);
    if (summary === null || !hasKey<ServicePackageOrder['packageId']>(PACKAGES, raw['packageId'])) return null;
    const packageName = PACKAGES[raw['packageId']];
    return {
      subject: `Nezáväzná objednávka: ${packageName}`,
      replyTo: email,
      text: [
        packageName,
        'Objednávka je nezáväzná. Vodič zatiaľ nič neplatí a čaká na vaše potvrdenie.',
        raw['addLawyerAppealReview'] === true
          ? 'Záujem o nezávislého advokáta: áno. Vodič súhlasí s odovzdaním kontaktu a popisu prípadu advokátovi.'
          : 'Záujem o nezávislého advokáta: nie.',
        '', ...contact,
        '', summary || 'Bez poznámky.',
        ...footer,
      ].join('\n'),
    };
  }

  return null;
}
