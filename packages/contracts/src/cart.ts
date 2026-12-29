import { z } from 'zod';

import { uuidSchema } from './primitives.js';

/**
 * O carrinho é o mesmo para qualquer item (ADR 0027): o que tem duração ocupa agenda; o que não tem
 * entra como retirada ou extra. API, web e app somam pela mesma regra.
 */
export const CART_MAX_LINES = 30;
export const CART_MAX_QUANTITY = 99;

export const cartLineSchema = z.object({
  itemId: uuidSchema,
  quantity: z.number().int().min(1).max(CART_MAX_QUANTITY),
});
export type CartLineInput = z.infer<typeof cartLineSchema>;

export const cartSchema = z
  .array(cartLineSchema)
  .min(1)
  .max(CART_MAX_LINES)
  .refine((lines) => new Set(lines.map((line) => line.itemId)).size === lines.length, {
    error: 'Item repetido no carrinho.',
  });

/** `id:quantidade,id:quantidade`: o carrinho cabe no endereço da página e na consulta de horários. */
export const formatCartParam = (lines: readonly CartLineInput[]) =>
  lines.map((line) => `${line.itemId}:${String(line.quantity)}`).join(',');

export function parseCartParam(value: string): CartLineInput[] | null {
  const lines = value.split(',').map((part) => {
    const [itemId, quantity, ...rest] = part.split(':');
    return rest.length === 0 ? { itemId, quantity: Number(quantity) } : null;
  });
  const parsed = cartSchema.safeParse(lines);
  return parsed.success ? parsed.data : null;
}

export const cartParamSchema = z
  .string()
  .max(1500)
  .transform((value, ctx) => {
    const lines = parseCartParam(value);
    if (lines) return lines;
    ctx.addIssue({ code: 'custom', message: 'Itens inválidos.' });
    return z.NEVER;
  });

export interface CartEntry {
  readonly quantity: number;
  /** Zero para o que não ocupa agenda. */
  readonly durationMinutes: number;
  readonly priceType: 'fixed' | 'from' | 'range' | 'on_request';
  readonly priceMinMinor: number | null;
  readonly priceMaxMinor: number | null;
}

/** Duração e preço de referência do carrinho; item sob consulta deixa o total sem valor, nunca zero. */
export function summarizeCart(lines: readonly CartEntry[]) {
  const durationMinutes = lines.reduce(
    (sum, line) => sum + line.durationMinutes * line.quantity,
    0,
  );
  if (lines.some((line) => line.priceType === 'on_request' || line.priceMinMinor === null)) {
    return {
      durationMinutes,
      priceType: 'on_request' as const,
      priceMinMinor: null,
      priceMaxMinor: null,
    };
  }
  const min = lines.reduce((sum, line) => sum + (line.priceMinMinor ?? 0) * line.quantity, 0);
  if (lines.every((line) => line.priceType === 'fixed')) {
    return {
      durationMinutes,
      priceType: 'fixed' as const,
      priceMinMinor: min,
      priceMaxMinor: null,
    };
  }
  if (lines.some((line) => line.priceType === 'from')) {
    return { durationMinutes, priceType: 'from' as const, priceMinMinor: min, priceMaxMinor: null };
  }
  const max = lines.reduce(
    (sum, line) => sum + (line.priceMaxMinor ?? line.priceMinMinor ?? 0) * line.quantity,
    0,
  );
  return { durationMinutes, priceType: 'range' as const, priceMinMinor: min, priceMaxMinor: max };
}

/** Nome curto do que foi marcado, para listas e avisos. */
export function cartLabel(lines: readonly { readonly name: string; readonly quantity: number }[]) {
  const [first, ...rest] = lines;
  if (!first) return '';
  const head = first.quantity > 1 ? `${String(first.quantity)}x ${first.name}` : first.name;
  if (rest.length === 0) return head;
  return `${head} + ${String(rest.length)} ${rest.length === 1 ? 'item' : 'itens'}`;
}

/**
 * Quem pode atender tudo o que tem duração. `null`: ninguém a escolher (nenhum item tem equipe).
 */
export function commonStaff<T extends { readonly id: string }>(
  items: readonly { readonly durationMinutes: number; readonly staff: readonly T[] }[],
): T[] | null {
  let found: T[] | null = null;
  for (const item of items) {
    if (item.durationMinutes === 0 || item.staff.length === 0) continue;
    found = found
      ? found.filter((member) => item.staff.some((other) => other.id === member.id))
      : [...item.staff];
  }
  return found;
}
