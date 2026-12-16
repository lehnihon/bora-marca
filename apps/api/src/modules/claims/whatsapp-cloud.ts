import { type FetchFn, postJson } from '../../common/provider-request.js';

export interface WhatsAppSettings {
  readonly accessToken: string;
  readonly phoneNumberId: string;
  readonly apiVersion: string;
  readonly templateName: string;
  readonly templateLanguage: string;
}

/**
 * Código de verificação pela Cloud API oficial da Meta (ADR 0017), com um modelo de categoria "authentication"
 * e botão de copiar código: o código vai no corpo e no botão.
 */
export class WhatsAppCloudClient {
  constructor(
    private readonly settings: WhatsAppSettings,
    private readonly fetchFn: FetchFn = fetch,
  ) {}

  async sendCode(phoneE164: string, code: string): Promise<void> {
    const { accessToken, phoneNumberId, apiVersion, templateName, templateLanguage } =
      this.settings;
    const parameters = [{ type: 'text', text: code }];
    await postJson(
      this.fetchFn,
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      { authorization: `Bearer ${accessToken}` },
      {
        messaging_product: 'whatsapp',
        to: phoneE164.replace(/^\+/, ''),
        type: 'template',
        template: {
          name: templateName,
          language: { code: templateLanguage },
          components: [
            { type: 'body', parameters },
            { type: 'button', sub_type: 'url', index: '0', parameters },
          ],
        },
      },
    );
  }
}
