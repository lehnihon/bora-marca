import type { Metadata } from 'next';

import { loadHomePromotions } from '../lib/api/promotions';
import { HomeScreen } from '../screens/HomeScreen';

export const metadata: Metadata = { title: 'Início' };

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const { cidade, bairro } = await searchParams;
  const one = (value: unknown) => (typeof value === 'string' ? value : undefined);
  return <HomeScreen promotions={await loadHomePromotions(one(cidade), one(bairro))} />;
}
