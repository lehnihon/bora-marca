'use server';

import { cookies } from 'next/headers';

import { ORIGIN_COOKIE, originSlug } from './viewer-origin';

/** Guarda (ou apaga) o bairro num cookie que o script da página não lê. */
export async function saveOrigin(slug: string | null): Promise<void> {
  const store = await cookies();
  const value = originSlug(slug ?? undefined);
  if (!value) {
    store.delete(ORIGIN_COOKIE);
    return;
  }
  store.set(ORIGIN_COOKIE, value, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 180,
    path: '/',
  });
}
