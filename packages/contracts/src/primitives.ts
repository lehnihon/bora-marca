import { z } from 'zod';

/** Telefone normalizado em E.164 (DATABASE_SCHEMA §2.1). Máscaras são só apresentação. */
export const phoneE164Schema = z
  .string()
  .regex(/^\+[1-9][0-9]{7,14}$/, 'Telefone deve estar no formato E.164');

function isIanaTimezone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    // Offsets fixos ("+03:00", "Etc/GMT+3") não são timezones de negócio/usuário.
    return /^[A-Za-z]+(?:\/[A-Za-z0-9_+-]+)+$/.test(value) && !value.startsWith('Etc/');
  } catch {
    return false;
  }
}

/** Nome IANA, como `America/Sao_Paulo`; offset fixo é recusado. */
export const ianaTimezoneSchema = z.string().refine(isIanaTimezone, 'Timezone IANA inválido');

/** Horário local `HH:MM` (24h), usado em horário silencioso e disponibilidade. */
export const localTimeSchema = z
  .string()
  .regex(/^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/, 'Horário deve estar no formato HH:MM');

/** Instante ISO 8601 com offset, serializado em UTC pela API. */
export const instantSchema = z.iso.datetime({ offset: true });

export const uuidSchema = z.uuid();

/** Medalha de nível exibida ao público (Ouro ou acima). Não é verificação e não muda a busca. */
export const medalSchema = z.enum(['gold', 'platinum', 'diamond']);
export type Medal = z.infer<typeof medalSchema>;
