import { type FetchFn, postJson } from '../../common/provider-request.js';
import type { MailerPort, TransactionalMail } from './mailer.port.js';

export interface BrevoSettings {
  readonly apiKey: string;
  readonly fromEmail: string;
  readonly fromName: string;
}

const URL = 'https://api.brevo.com/v3/smtp/email';

/** E-mail transacional pela API da Brevo (ADR 0017). */
export class BrevoMailer implements MailerPort {
  constructor(
    private readonly settings: BrevoSettings,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async send(mail: TransactionalMail): Promise<void> {
    const { apiKey, fromEmail, fromName } = this.settings;
    // Confirmação e recuperação já trazem o link no texto; o aviso só o tem em `actionUrl`.
    const link = mail.actionUrl && !mail.text.includes(mail.actionUrl) ? mail.actionUrl : null;
    await postJson(
      this.fetchFn,
      URL,
      { 'api-key': apiKey },
      {
        sender: { email: fromEmail, name: fromName },
        to: [{ email: mail.to }],
        subject: mail.subject,
        textContent: link ? `${mail.text}\n\n${link}` : mail.text,
      },
    );
  }
}
