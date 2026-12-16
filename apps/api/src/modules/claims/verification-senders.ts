import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import type { VerificationMessage, VerificationSender } from './verification.port.js';

export class MemoryVerificationSender implements VerificationSender {
  readonly sent: VerificationMessage[] = [];

  send(message: VerificationMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}

/** Desenvolvimento: grava em `.dev-mailbox/`, ignorado pelo git. */
export class FileVerificationSender implements VerificationSender {
  private readonly dir: string;

  constructor(dir: string) {
    this.dir = resolve(dir);
  }

  async send(message: VerificationMessage): Promise<void> {
    await mkdir(this.dir, { recursive: true, mode: 0o700 });
    const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-claim-code-${randomUUID()}.json`;
    await writeFile(join(this.dir, name), `${JSON.stringify(message, null, 2)}\n`, {
      mode: 0o600,
    });
  }
}
