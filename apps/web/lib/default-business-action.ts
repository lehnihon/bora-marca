'use server';

import { cookies } from 'next/headers';

import { DEFAULT_BUSINESS_COOKIE } from './default-business';

const ID = /^[0-9a-f-]{36}$/;

export async function saveDefaultBusiness(businessId: string): Promise<void> {
  if (!ID.test(businessId)) return;
  (await cookies()).set(DEFAULT_BUSINESS_COOKIE, businessId, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
  });
}
