import type { Metadata } from 'next';

import { MarketingHomeScreen } from '../screens/MarketingHomeScreen';

const description =
  'Encontre serviços e produtos locais em Socorro-SP: agende horários, peça orçamentos e faça pedidos, com pagamento combinado diretamente com quem faz.';

export const metadata: Metadata = {
  title: { absolute: 'Bora Marca — Serviços e produtos locais em Socorro-SP' },
  description,
  alternates: { canonical: '/' },
  openGraph: {
    title: 'Seu bairro tem talento. Bora marcar?',
    description,
    url: '/',
    siteName: 'Bora Marca',
    locale: 'pt_BR',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Seu bairro tem talento. Bora marcar?',
    description,
  },
};

// Static-first: a rota é pré-renderizada no build e nunca lê request, cookies ou sessão.
export const dynamic = 'force-static';

export default function HomePage() {
  return <MarketingHomeScreen />;
}
