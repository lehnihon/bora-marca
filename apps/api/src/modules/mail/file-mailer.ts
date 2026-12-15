import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import type { MailerPort, TransactionalMail } from './mailer.port.js';

/**
 * Adapter de desenvolvimento: grava cada mensagem como JSON em `.dev-mailbox/` (ignorado pelo git), para abrir
 * o link de verificação/recuperação localmente sem imprimir tokens no terminal. Bloqueado fora de ambiente local
 * pela validação de configuração.
 */
export class FileMailer implements MailerPort {
  private readonly dir: string;

  constructor(dir: string) {
    this.dir = resolve(dir);
  }

  async send(mail: TransactionalMail): Promise<void> {
    await mkdir(this.dir, { recursive: true, mode: 0o700 });
    const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-${mail.kind}-${randomUUID()}.json`;
    await writeFile(join(this.dir, name), `${JSON.stringify(mail, null, 2)}\n`, { mode: 0o600 });
  }
}
