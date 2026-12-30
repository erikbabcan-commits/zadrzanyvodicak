import { createTransport } from 'nodemailer';
import { buildSubmissionMail, SUBMISSION_RECIPIENT } from '../src/app/core/submission-mail.js';

const MAX_BODY_CHARS = 12_000;

function reply(status: number, error?: string): Response {
  return Response.json(error ? { ok: false, error } : { ok: true }, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}

/** Prehliadač pri POST vždy pošle Origin. Prijímame iba formuláre z tejto istej adresy. */
function isSameOrigin(request: Request): boolean {
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  try {
    return !!host && new URL(request.headers.get('origin') ?? '').host === host;
  } catch {
    return false;
  }
}

/** Prijme dopyt alebo nezáväznú objednávku a pošle ju do schránky prevádzkovateľa. */
export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return reply(403, 'origin');

  let body: Record<string, unknown>;
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_CHARS) return reply(413, 'too_large');
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null) return reply(400, 'invalid');
    body = parsed as Record<string, unknown>;
  } catch {
    return reply(400, 'invalid');
  }

  // Skryté pole vypĺňajú iba roboty.
  if (body['trap']) return reply(400, 'invalid');
  const mail = buildSubmissionMail(body['kind'], body['data']);
  if (!mail) return reply(400, 'invalid');

  const user = process.env['SMTP_USER'];
  const pass = process.env['SMTP_PASS'];
  if (!user || !pass) {
    console.error('dopyt: chýba SMTP_USER alebo SMTP_PASS. Doplňte ich vo Vercel → Settings → Environment Variables a nasaďte web znova.');
    return reply(503, 'not_configured');
  }

  const host = process.env['SMTP_HOST'] || 'smtp.m1.websupport.sk';
  const port = Number(process.env['SMTP_PORT'] || 465);
  try {
    await createTransport({
      host,
      port,
      secure: port === 465,
      // Bez šifrovania iba pri skúške proti vlastnému počítaču.
      requireTLS: port !== 465 && host !== '127.0.0.1',
      auth: { user, pass },
      connectionTimeout: 8_000,
      greetingTimeout: 8_000,
      socketTimeout: 12_000,
    }).sendMail({
      from: { name: 'Portál pre vodičov', address: user },
      to: SUBMISSION_RECIPIENT,
      replyTo: mail.replyTo,
      subject: mail.subject,
      text: mail.text,
    });
    return reply(200);
  } catch (error) {
    // Iba kód chyby. Obsah správy ani údaje vodiča do záznamov nepatria.
    console.error('dopyt: odoslanie zlyhalo', (error as { code?: string }).code ?? 'neznáma chyba');
    return reply(502, 'send_failed');
  }
}
