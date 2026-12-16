import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from 'node:crypto';

/**
 * Chaves derivadas do segredo do servidor, uma por finalidade, fora do banco. HMAC impede reverter um código curto
 * ou um contato a partir de um vazamento só do banco (FR-CLAIM-005).
 */
export class FieldCrypto {
  private readonly hashKey: Buffer;
  private readonly cipherKey: Buffer;

  constructor(secret: string) {
    const derive = (label: string) => createHmac('sha256', secret).update(label).digest();
    this.hashKey = derive('claims:hash');
    this.cipherKey = derive('claims:cipher');
  }

  newCode(): string {
    return String(randomInt(0, 1_000_000)).padStart(6, '0');
  }

  /** `purpose` separa os usos: o mesmo texto gera resumos diferentes em contextos diferentes. */
  hash(purpose: string, value: string): string {
    return createHmac('sha256', this.hashKey).update(`${purpose}:${value}`).digest('hex');
  }

  matches(expected: string, purpose: string, value: string): boolean {
    return timingSafeEqual(
      Buffer.from(expected, 'hex'),
      Buffer.from(this.hash(purpose, value), 'hex'),
    );
  }

  encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.cipherKey, iv);
    const body = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), body].map((part) => part.toString('base64url')).join('.');
  }

  decrypt(value: string): string {
    const [iv, tag, body] = value.split('.').map((part) => Buffer.from(part, 'base64url'));
    if (!iv || !tag || !body) throw new Error('invalid ciphertext');
    const decipher = createDecipheriv('aes-256-gcm', this.cipherKey, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
  }
}
