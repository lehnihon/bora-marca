import type { MailerPort, TransactionalMail } from './mailer.port.js';

/** Adapter de testes: guarda as mensagens em memória para o teste ler o link. */
export class MemoryMailer implements MailerPort {
  readonly sent: TransactionalMail[] = [];

  send(mail: TransactionalMail): Promise<void> {
    this.sent.push(mail);
    return Promise.resolve();
  }

  lastTo(to: string, kind?: TransactionalMail['kind']): TransactionalMail | undefined {
    return [...this.sent]
      .reverse()
      .find((mail) => mail.to === to && (kind === undefined || mail.kind === kind));
  }
}
