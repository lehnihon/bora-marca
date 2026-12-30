import { type BookingOptions, bookingOptionsSchema } from '@bora-marca/contracts';

import { api } from './client';

/** Só cobre o intervalo entre ver a lista de quem está livre e tocar em um nome. */
const FRESH_MS = 30_000;

const loaded = new Map<string, { readonly data: BookingOptions; readonly at: number }>();

/** Para os testes começarem sem nada guardado. */
export function forgetBookingOptions(): void {
  loaded.clear();
}

export async function loadBookingOptions(slug: string): Promise<BookingOptions> {
  const data = await api.request(
    `/profiles/${encodeURIComponent(slug)}/booking`,
    bookingOptionsSchema,
  );
  loaded.set(slug, { data, at: Date.now() });
  return data;
}

/** Busca antes do toque, para a confirmação abrir sem carregamento. Erro aqui não aparece. */
export function preloadBookingOptions(slug: string): void {
  if (!recentBookingOptions(slug)) void loadBookingOptions(slug).catch(() => undefined);
}

export function recentBookingOptions(slug: string): BookingOptions | undefined {
  const entry = loaded.get(slug);
  return entry && Date.now() - entry.at < FRESH_MS ? entry.data : undefined;
}
