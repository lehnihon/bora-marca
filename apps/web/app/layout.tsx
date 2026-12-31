import type { Metadata, Viewport } from 'next';
import { Manrope, Sora } from 'next/font/google';
import type { ReactNode } from 'react';

import { AppHeader } from '../components/AppHeader';
import { TabBar } from '../components/AppNav';
import { Celebration } from '../components/Celebration';
import { Toaster } from '../components/Toaster';
import { loadDefaultBusinessId } from '../lib/api/business';
import { getSession } from '../lib/api/server';
import { resolveServerEnv } from '../lib/server-env';
import '../styles/globals.css';

// Fontes self-hosted no build (next/font), OFL 1.1.
const sora = Sora({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-sora' });
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
});

const { indexable } = resolveServerEnv(process.env);

export const metadata: Metadata = {
  applicationName: 'Bora Marca',
  title: { default: 'Bora Marca', template: '%s · Bora Marca' },
  // O app autenticado não é indexado; páginas públicas indexáveis ficam no site institucional.
  robots: { index: false, follow: indexable },
};

export const viewport: Viewport = {
  themeColor: '#FAFAF7',
  colorScheme: 'light',
};

export default async function RootLayout({ children }: { readonly children: ReactNode }) {
  const session = await getSession();
  const professional =
    session.status === 'authenticated' && session.me.accountType === 'professional';
  const businessId = await loadDefaultBusinessId(professional);
  return (
    <html lang="pt-BR" className={`${sora.variable} ${manrope.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <AppHeader professional={professional} businessId={businessId} />
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto w-full max-w-site flex-1 px-4 pt-6 pb-[calc(8rem+env(safe-area-inset-bottom))] outline-none sm:px-6 md:py-10"
        >
          <div className="mx-auto w-full max-w-3xl">{children}</div>
        </main>
        <TabBar professional={professional} businessId={businessId} />
        <Toaster />
        <Celebration />
      </body>
    </html>
  );
}
