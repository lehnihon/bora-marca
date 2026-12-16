import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

/** Falha de envio: só o que é transitório é repetido; token inválido é revogado. */
export class DeliveryError extends Error {
  constructor(
    readonly code: 'unavailable' | 'rejected' | 'invalid_token',
    readonly transient: boolean,
  ) {
    super(code);
    this.name = 'DeliveryError';
  }
}

export interface PushMessage {
  readonly token: string;
  readonly title: string;
  readonly body: string;
  readonly route: string | null;
  readonly idempotencyKey: string;
}

/** Push real ainda não tem fornecedor escolhido (DEP-COMMS-001). */
export interface PushSender {
  readonly providerKey: string;
  send(message: PushMessage): Promise<{ messageId: string }>;
}

export const PUSH_SENDER = Symbol('PUSH_SENDER');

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
