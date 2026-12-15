/**
 * Conversões do valor do formulário para o formato canônico do contrato (ADR 0003): máscara é
 * apresentação. Os valores chegam já sem máscara pelo `parse` das máscaras do Bit Form.
 */

/** Dígitos de telefone BR (DDD + número) → E.164. Vazio → `null`. */
export function toPhoneE164(digits: string): string | null {
  const clean = digits.replace(/\D/g, '');
  return clean ? `+55${clean}` : null;
}

/** E.164 brasileiro → dígitos para o campo mascarado. */
export function fromPhoneE164(value: string | null): string {
  if (!value) return '';
  return value.startsWith('+55') ? value.slice(3) : value.replace(/\D/g, '');
}

/** Reais (número do `maskBRL`) → centavos inteiros. */
export function toMinorUnits(amount: number): number {
  return Math.round(amount * 100);
}

/** `DD/MM/AAAA` → `AAAA-MM-DD`; data inexistente → `null`. */
export function toIsoDate(display: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(display);
  if (!match) return null;
  const [, day, month, year] = match as unknown as [string, string, string, string];
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return null;
  }
  return `${year}-${month}-${day}`;
}
