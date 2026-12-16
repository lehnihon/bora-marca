/** Mensagem transacional. `actionUrl` contém token de uso único: nunca vai para logs. */
export interface TransactionalMail {
  readonly kind: 'email_verification' | 'password_reset' | 'notification' | 'claim_code';
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly actionUrl?: string;
}

/** Port de e-mail (AGENTS §10). Adapter real: Brevo (ADR 0017). */
export interface MailerPort {
  send(mail: TransactionalMail): Promise<void>;
}

export const MAILER = Symbol('MAILER');
