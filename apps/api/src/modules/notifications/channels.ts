import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { DeliveryError } from '../../common/delivery-error.js';

export { DeliveryError };

export interface PushMessage {
  /** Aviso da caixa interna: o app marca como lido quando a pessoa toca no push. */
  readonly notificationId: string;
  readonly token: string;
  readonly title: string;
  readonly body: string;
  readonly route: string | null;
  readonly idempotencyKey: string;
}

/** Porta de envio: Expo Push fora do ambiente local (ADR 0025). */
export interface PushSender {
  readonly providerKey: string;
  send(message: PushMessage): Promise<{ messageId: string }>;
}

export const PUSH_SENDER = Symbol('PUSH_SENDER');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_TIMEOUT_MS = 10_000;

interface ExpoTicket {
  readonly status?: string;
  readonly id?: string;
  readonly details?: { readonly error?: string };
}

/**
 * Expo Push (ADR 0025): um serviço para Android e iOS. Aceito pela Expo não significa entregue no
 * aparelho. A API não recebe chave de idempotência: a repetição é contida pela fila.
 */
export class ExpoPushSender implements PushSender {
  readonly providerKey = 'expo';

  constructor(
    private readonly accessToken: string | null,
    private readonly url = EXPO_PUSH_URL,
  ) {}

  async send(message: PushMessage): Promise<{ messageId: string }> {
    let response: Response;
    try {
      response = await fetch(this.url, {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          ...(this.accessToken ? { authorization: `Bearer ${this.accessToken}` } : {}),
        },
        body: JSON.stringify({
          to: message.token,
          title: message.title,
          body: message.body,
          sound: 'default',
          channelId: 'default',
          data: { route: message.route, notificationId: message.notificationId },
        }),
        signal: AbortSignal.timeout(EXPO_TIMEOUT_MS),
      });
    } catch {
      throw new DeliveryError('unavailable', true);
    }
    if (response.status === 429 || response.status >= 500) {
      throw new DeliveryError('unavailable', true);
    }
    if (!response.ok) throw new DeliveryError('rejected', false);
    const body = (await response.json().catch(() => null)) as { data?: ExpoTicket } | null;
    const ticket = body?.data;
    if (ticket?.status === 'ok' && ticket.id) return { messageId: ticket.id };
    const reason = ticket?.details?.error;
    if (reason === 'DeviceNotRegistered') throw new DeliveryError('invalid_token', false);
    if (reason === 'MessageRateExceeded') throw new DeliveryError('unavailable', true);
    throw new DeliveryError('rejected', false);
  }
}

export class MemoryPushSender implements PushSender {
  readonly providerKey = 'memory';
  readonly sent: PushMessage[] = [];
  /** Testes empilham falhas, consumidas na ordem. */
  readonly failures: DeliveryError[] = [];

  send(message: PushMessage): Promise<{ messageId: string }> {
    const failure = this.failures.shift();
    if (failure) return Promise.reject(failure);
    this.sent.push(message);
    return Promise.resolve({ messageId: randomUUID() });
  }
}

/** Desenvolvimento: grava em `.dev-mailbox/`. */
export class FilePushSender implements PushSender {
  readonly providerKey = 'file';
  private readonly dir: string;

  constructor(dir: string) {
    this.dir = resolve(dir);
  }

  async send(message: PushMessage): Promise<{ messageId: string }> {
    await mkdir(this.dir, { recursive: true, mode: 0o700 });
    const messageId = randomUUID();
    // O token do aparelho não vai para o arquivo.
    const safe = {
      title: message.title,
      body: message.body,
      route: message.route,
      idempotencyKey: message.idempotencyKey,
    };
    await writeFile(
      join(this.dir, `${new Date().toISOString().replace(/[:.]/g, '-')}-push-${messageId}.json`),
      `${JSON.stringify(safe, null, 2)}\n`,
      { mode: 0o600 },
    );
    return { messageId };
  }
}
