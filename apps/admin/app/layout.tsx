import type { Metadata, Viewport } from 'next';
import { Manrope, Sora } from 'next/font/google';
import type { ReactNode } from 'react';

import { Toaster } from '../components/Toaster';
import '../styles/globals.css';

// Fontes self-hosted no build (next/font), sob SIL Open Font License 1.1.
const sora = Sora({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-sora' });
const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
});

export const metadata: Metadata = {
  applicationName: 'Bora Marca Backoffice',
  title: { default: 'Backoffice', template: '%s · Backoffice Bora Marca' },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: '#FAFAF7', colorScheme: 'light' };

export default function RootLayout({ children }: { readonly children: ReactNode }) {
  return (
    <html lang="pt-BR" className={`${sora.variable} ${manrope.variable}`}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
