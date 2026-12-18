import type { Metadata } from 'next';

import { loadHomePromotions } from '../lib/api/promotions';
import { HomeScreen } from '../screens/HomeScreen';

export const metadata: Metadata = { title: 'Início' };

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const { cidade } = await searchParams;
  return (
    <HomeScreen
      promotions={await loadHomePromotions(typeof cidade === 'string' ? cidade : undefined)}
    />
  );
}
