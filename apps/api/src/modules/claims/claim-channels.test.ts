import { describe, expect, it } from 'vitest';

import { contactChannels } from './claim-channels.js';

describe('canais de verificação', () => {
  it('oferece WhatsApp, SMS e e-mail de domínio próprio, sempre mascarados', () => {
    const channels = contactChannels({
      phoneE164: '+5519900001234',
      email: 'contato@empresa.test',
    });
    expect(channels.map((item) => item.channel)).toEqual(['whatsapp', 'sms', 'corporate_email']);
    expect(channels.map((item) => item.destinationMasked)).toEqual([
      '+5519•••••34',
      '+5519•••••34',
      'c•••@empresa.test',
    ]);
  });

  it('e-mail gratuito não serve de prova', () => {
    expect(contactChannels({ phoneE164: null, email: 'negocio@gmail.com' })).toEqual([]);
  });
});
