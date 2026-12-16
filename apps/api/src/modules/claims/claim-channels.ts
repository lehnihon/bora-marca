import type { VerificationChannel } from '@bora-marca/contracts';

/** E-mail gratuito não comprova vínculo com o negócio (FR-CLAIM-004). */
const FREE_DOMAINS = new Set([
  'gmail.com',
  'hotmail.com',
  'hotmail.com.br',
  'outlook.com',
  'outlook.com.br',
  'live.com',
  'yahoo.com',
  'yahoo.com.br',
  'icloud.com',
  'bol.com.br',
  'uol.com.br',
  'terra.com.br',
  'proton.me',
  'protonmail.com',
]);

export interface ContactChannel {
  readonly channel: VerificationChannel;
  readonly destination: string;
  readonly destinationMasked: string;
}

const maskPhone = (phone: string) => `${phone.slice(0, 5)}•••••${phone.slice(-2)}`;
const maskEmail = (email: string) => {
  const [local = '', domain = ''] = email.split('@');
  return `${local.slice(0, 1)}•••@${domain}`;
};

/** Canais que os contatos comerciais do perfil permitem; nada informado pelo solicitante entra aqui. */
export function contactChannels(business: {
  readonly phoneE164: string | null;
  readonly email: string | null;
}): ContactChannel[] {
  const channels: ContactChannel[] = [];
  const { phoneE164: phone, email } = business;
  if (phone) {
    for (const channel of ['whatsapp', 'sms'] as const) {
      channels.push({ channel, destination: phone, destinationMasked: maskPhone(phone) });
    }
  }
  const domain = email?.split('@')[1]?.toLowerCase();
  if (email && domain && !FREE_DOMAINS.has(domain)) {
    channels.push({
      channel: 'corporate_email',
      destination: email.toLowerCase(),
      destinationMasked: maskEmail(email.toLowerCase()),
    });
  }
  return channels;
}
