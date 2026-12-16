import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

import { DeliveryError } from '../../common/delivery-error.js';
import type { MailerPort } from '../mail/mailer.port.js';
import type { VerificationMessage, VerificationSender } from './verification.port.js';
import type { WhatsAppCloudClient } from './whatsapp-cloud.js';

export class MemoryVerificationSender implements VerificationSender {
  readonly sent: VerificationMessage[] = [];

  supports(): boolean {
    return true;
  }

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

  supports(): boolean {
    return true;
  }

  async send(message: VerificationMessage): Promise<void> {
    await mkdir(this.dir, { recursive: true, mode: 0o700 });
    const name = `${new Date().toISOString().replace(/[:.]/g, '-')}-claim-code-${randomUUID()}.json`;
    await writeFile(join(this.dir, name), `${JSON.stringify(message, null, 2)}\n`, {
      mode: 0o600,
    });
  }
}

interface Providers {
  readonly whatsapp: WhatsAppCloudClient | null;
  /** Preenchido só com um fornecedor real de e-mail. */
  readonly mailer: MailerPort | null;
  /** Cobre no ambiente local o que não tem fornecedor configurado. */
  readonly fallback: VerificationSender | null;
}

/** Escolhe o fornecedor de cada canal. */
export class ProviderVerificationSender implements VerificationSender {
  constructor(private readonly providers: Providers) {}

  supports(channel: VerificationMessage['channel']): boolean {
    const { whatsapp, mailer, fallback } = this.providers;
    const provider = channel === 'whatsapp' ? whatsapp : mailer;
    return provider !== null || fallback !== null;
  }

  async send(message: VerificationMessage): Promise<void> {
    const { whatsapp, mailer, fallback } = this.providers;
    if (message.channel === 'whatsapp' && whatsapp) {
      return whatsapp.sendCode(message.destination, message.code);
    }
    if (message.channel === 'corporate_email' && mailer) {
      return mailer.send({
        kind: 'claim_code',
        to: message.destination,
        subject: 'Seu código de verificação no Bora Marca',
        text: `Seu código é ${message.code}. Ele vale por 10 minutos. Se você não pediu, ignore esta mensagem.`,
      });
    }
    if (fallback) return fallback.send(message);
    throw new DeliveryError('unavailable', false);
  }
}
