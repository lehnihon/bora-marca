import type { Metadata, Viewport } from 'next';
import { Manrope, Sora } from 'next/font/google';
import type { ReactNode } from 'react';

import { siteConfig } from '../lib/site-config';
import '../styles/globals.css';

// Fontes self-hosted no build (next/font): nenhuma requisição a terceiros em runtime.
// Sora e Manrope são distribuídas sob SIL Open Font License 1.1.
const sora = Sora({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-sora' });
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
});

export const metadata: Metadata = {
  metadataBase: siteConfig.siteUrl,
  applicationName: 'Bora Marca',
  title: { default: 'Bora Marca', template: '%s · Bora Marca' },
  robots: siteConfig.indexable ? { index: true, follow: true } : { index: false, follow: false },
  openGraph: { siteName: 'Bora Marca', locale: 'pt_BR', type: 'website' },
};

export const viewport: Viewport = {
  themeColor: '#FAFAF7',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${sora.variable} ${manrope.variable}`}>
      <body>{children}</body>
    </html>
  );
}
