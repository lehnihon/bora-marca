'use server';

import { cookies } from 'next/headers';

import { ORIGIN_COOKIE, originSlug } from './viewer-origin';

/** `off`: a pessoa apagou. `asked`: já pedimos há menos de 3 dias. */
const OFF_COOKIE = 'bm_location_off';
const ASKED_COOKIE = 'bm_location_asked';
const YEAR = 60 * 60 * 24 * 365;

const options = (maxAge: number) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  maxAge,
  path: '/',
});

/** Guarda (ou apaga) o bairro num cookie que o script da página não lê. */
export async function saveOrigin(slug: string | null): Promise<void> {
  const store = await cookies();
  const value = originSlug(slug ?? undefined);
  if (!value) {
    store.delete(ORIGIN_COOKIE);
    // Quem apagou não é perguntado de novo sozinho.
    store.set(OFF_COOKIE, '1', options(YEAR));
    return;
  }
  store.delete(OFF_COOKIE);
  store.set(ORIGIN_COOKIE, value, options(YEAR / 2));
}

/**
 * Se é hora de pedir a localização sozinho. Com a permissão já dada, sempre; sem ela, no máximo uma vez a
 * cada 3 dias; nunca depois de a pessoa apagar.
 */
export async function takeLocationTurn(granted: boolean): Promise<boolean> {
  const store = await cookies();
  if (store.has(OFF_COOKIE)) return false;
  if (granted) return true;
  if (store.has(ASKED_COOKIE)) return false;
  store.set(ASKED_COOKIE, '1', options(60 * 60 * 24 * 3));
  return true;
}
