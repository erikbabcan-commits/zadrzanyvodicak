import { createServer, Server, Socket } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from '../../../api/dopyt';
import { withInquiryConsent } from './submission-mail';

const inquiry = {
  id: 'inq-1', specialistName: 'Dopravný advokát – Žilinský kraj', category: 'advokat',
  region: 'Žilinský kraj', caseClassification: 'Priestupok', urgency: 'standard',
  clientName: 'Ján Vodič', clientPhone: '0900 000 000', clientEmail: 'jan@example.sk',
  message: withInquiryConsent('Prosím o pomoc.', '2026-12-30T10:00:00Z'),
};
const order = {
  id: 'ord-1', packageId: 'complete_99', totalPriceEur: 1, addLawyerAppealReview: true,
  region: 'Žilinský kraj', caseSummary: '', clientName: 'Ján Vodič',
  clientPhone: '0900 000 000', clientEmail: 'jan@example.sk',
};
const post = (body: unknown, origin = 'https://portal.test') =>
  POST({
    headers: new Map(Object.entries({ host: 'portal.test', origin })),
    text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
  } as unknown as Request);

describe('api/dopyt', () => {
  beforeEach(() => {
    vi.stubEnv('SMTP_USER', '');
    vi.stubEnv('SMTP_PASS', '');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('rejects foreign origins, robots and incomplete or unsafe data', async () => {
    const send = { kind: 'dopyt', data: inquiry };
    expect((await post(send, 'https://evil.test')).status).toBe(403);
    expect((await post(send, '')).status).toBe(403);
    expect((await post('{')).status).toBe(400);
    expect((await post('x'.repeat(13_000))).status).toBe(413);
    expect((await post({ ...send, trap: 'spam' })).status).toBe(400);
    for (const bad of [
      { message: 'Bez súhlasu' },
      { clientEmail: 'jan@example.sk, iny@example.sk' },
      { clientName: 'Ján\r\nBcc: iny@example.sk' },
      { clientPhone: '' },
      { region: 'Neznámy kraj' },
      { category: 'toString' },
      { clientName: 'x'.repeat(121) },
    ]) {
      expect((await post({ kind: 'dopyt', data: { ...inquiry, ...bad } })).status, JSON.stringify(bad)).toBe(400);
    }
    expect((await post({ kind: 'objednavka', data: { ...order, packageId: 'x' } })).status).toBe(400);
  });

  it('reports a missing mailbox password without leaking the message', async () => {
    const response = await post({ kind: 'dopyt', data: inquiry });
    expect(response.status).toBe(503);
    const logged = JSON.stringify(vi.mocked(console.error).mock.calls);
    expect(logged).toContain('SMTP_PASS');
    expect(logged).not.toContain('Vodič');
  });

  describe('with a local mailbox', () => {
    let server: Server;
    let received: string;
    let accept: boolean;

    beforeEach(async () => {
      received = '';
      accept = true;
      server = createServer((socket: Socket) => {
        let inData = false;
        socket.on('error', () => undefined);
        socket.write('220 test\r\n');
        socket.on('data', (chunk) => {
          const text = chunk.toString();
          received += text;
          if (inData) {
            if (received.endsWith('\r\n.\r\n')) { inData = false; socket.write('250 ok\r\n'); }
          } else if (/^EHLO/.test(text)) socket.write('250-test\r\n250 AUTH PLAIN\r\n');
          else if (/^AUTH/.test(text)) socket.write(accept ? '235 ok\r\n' : '535 no\r\n');
          else if (/^DATA/.test(text)) { inData = true; socket.write('354 go\r\n'); }
          else if (/^QUIT/.test(text)) socket.end('221 bye\r\n');
          else socket.write('250 ok\r\n');
        });
      });
      await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
      vi.stubEnv('SMTP_HOST', '127.0.0.1');
      vi.stubEnv('SMTP_PORT', String((server.address() as { port: number }).port));
      vi.stubEnv('SMTP_USER', 'schranka@example.sk');
      vi.stubEnv('SMTP_PASS', 'iba-pre-test');
    });
    afterEach(() => new Promise<void>((resolve) => server.close(() => resolve())));

    /** Telo správy je zakódované, preto ho pred kontrolou dekódujeme. */
    const body = () => {
      const raw = received.split('\r\n\r\n').slice(1).join('\r\n\r\n');
      if (/Content-Transfer-Encoding: base64/i.test(received)) {
        return Buffer.from(raw.split('\r\n.\r\n')[0], 'base64').toString();
      }
      return Buffer.from(
        raw.replace(/=\r\n/g, '').replace(/=([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16))),
        'latin1',
      ).toString('utf8');
    };

    it('delivers an inquiry only to the operator, with replies going to the driver', async () => {
      const response = await post({ kind: 'dopyt', data: { ...inquiry, to: 'iny@example.sk' } });
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ ok: true });
      expect(received.match(/RCPT TO:<[^>]+>/g)).toEqual(['RCPT TO:<support@vorkei.com>']);
      expect(received).toMatch(/Reply-To: jan@example\.sk/i);
      expect(body()).toContain('Súhlasím, aby EB-EU s. r. o. odovzdala môj kontakt');
      expect(body()).toContain('Ján Vodič');
    });

    it('takes the package price from the server, not from the browser', async () => {
      expect((await post({ kind: 'objednavka', data: order })).status).toBe(200);
      expect(body()).toContain('Balík Kompletný servis (99 €)');
      expect(body()).toContain('Objednávka je nezáväzná');
    });

    it('does not confirm a message that the mailbox refused', async () => {
      accept = false;
      const response = await post({ kind: 'dopyt', data: inquiry });
      expect(response.status).toBe(502);
      expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain('Vodič');
    });
  });
});
