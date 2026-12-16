import { describe, expect, it, vi } from 'vitest';

import type { FetchFn } from '../../common/provider-request.js';
import { BrevoMailer } from '../mail/brevo-mailer.js';
import { MemoryMailer } from '../mail/memory-mailer.js';
import { MemoryVerificationSender, ProviderVerificationSender } from './verification-senders.js';
import { WhatsAppCloudClient } from './whatsapp-cloud.js';

const answering = (status: number) =>
  vi.fn<FetchFn>(() => Promise.resolve(new Response('{}', { status })));
const sentBody = (fetchFn: ReturnType<typeof answering>) =>
  JSON.parse(fetchFn.mock.calls[0]?.[1]?.body as string) as unknown;

const brevo = { apiKey: 'test-key', fromEmail: 'no-reply@example.test', fromName: 'Bora Marca' };
const meta = {
  accessToken: 'test-token',
  phoneNumberId: '123',
  apiVersion: 'v1.0',
  templateName: 'code',
  templateLanguage: 'pt_BR',
};

describe('Brevo', () => {
  const mail = { kind: 'notification' as const, to: 'a@example.test', subject: 'Aviso' };

  it('envia texto com o link do aviso, autenticado por api-key', async () => {
    const fetchFn = answering(201);
    await new BrevoMailer(brevo, fetchFn).send({
      ...mail,
      text: 'Seu horário mudou.',
      actionUrl: 'https://example.test/a',
    });
    expect(fetchFn.mock.calls[0]?.[0]).toBe('https://api.brevo.com/v3/smtp/email');
    expect(fetchFn.mock.calls[0]?.[1]?.headers).toMatchObject({ 'api-key': 'test-key' });
    expect(sentBody(fetchFn)).toEqual({
      sender: { email: 'no-reply@example.test', name: 'Bora Marca' },
      to: [{ email: 'a@example.test' }],
      subject: 'Aviso',
      textContent: 'Seu horário mudou.\n\nhttps://example.test/a',
    });
  });

  it.each([
    [500, true],
    [429, true],
    [400, false],
    [401, false],
  ])('status %i: transitório = %s, sem vazar a resposta', async (status, transient) => {
    const send = new BrevoMailer(brevo, answering(status)).send({ ...mail, text: 'x' });
    await expect(send).rejects.toMatchObject({ name: 'DeliveryError', transient });
  });

  it('falha de rede é transitória', async () => {
    const offline: FetchFn = () => Promise.reject(new TypeError('network'));
    await expect(
      new BrevoMailer(brevo, offline).send({ ...mail, text: 'x' }),
    ).rejects.toMatchObject({ code: 'unavailable', transient: true });
  });
});

describe('WhatsApp Cloud API', () => {
  it('manda o código no corpo e no botão do modelo, sem o + no número', async () => {
    const fetchFn = answering(200);
    await new WhatsAppCloudClient(meta, fetchFn).sendCode('+5519900001234', '123456');
    expect(fetchFn.mock.calls[0]?.[0]).toBe('https://graph.facebook.com/v1.0/123/messages');
    expect(fetchFn.mock.calls[0]?.[1]?.headers).toMatchObject({
      authorization: 'Bearer test-token',
    });
    const parameters = [{ type: 'text', text: '123456' }];
    expect(sentBody(fetchFn)).toMatchObject({
      messaging_product: 'whatsapp',
      to: '5519900001234',
      template: {
        name: 'code',
        language: { code: 'pt_BR' },
        components: [
          { type: 'body', parameters },
          { type: 'button', sub_type: 'url', index: '0', parameters },
        ],
      },
    });
  });
});

describe('canais oferecidos', () => {
  it('sem credenciais e fora do ambiente local, nenhum canal', () => {
    const sender = new ProviderVerificationSender({ whatsapp: null, mailer: null, fallback: null });
    expect(sender.supports('whatsapp')).toBe(false);
    expect(sender.supports('corporate_email')).toBe(false);
  });

  it('só com Brevo, apenas e-mail', async () => {
    const mailer = new MemoryMailer();
    const sender = new ProviderVerificationSender({ whatsapp: null, mailer, fallback: null });
    expect(sender.supports('whatsapp')).toBe(false);
    await sender.send({
      channel: 'corporate_email',
      destination: 'c@example.test',
      code: '654321',
    });
    expect(mailer.lastTo('c@example.test', 'claim_code')?.text).toContain('654321');
  });

  it('no ambiente local, o que falta cai na caixa de desenvolvimento', async () => {
    const fallback = new MemoryVerificationSender();
    const fetchFn = answering(200);
    const sender = new ProviderVerificationSender({
      whatsapp: new WhatsAppCloudClient(meta, fetchFn),
      mailer: null,
      fallback,
    });
    await sender.send({ channel: 'corporate_email', destination: 'c@example.test', code: '1' });
    await sender.send({ channel: 'whatsapp', destination: '+5519900001234', code: '2' });
    expect(fallback.sent).toHaveLength(1);
    expect(fetchFn).toHaveBeenCalledOnce();
  });
});
