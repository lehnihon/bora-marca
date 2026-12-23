import type { Metadata } from 'next';

import { loadMemberHome } from '../lib/api/home';
import { loadHomePromotions } from '../lib/api/promotions';
import { getCustomerSession } from '../lib/api/account';
import { HomeScreen } from '../screens/HomeScreen';

export const metadata: Metadata = { title: 'Início' };

export default async function HomePage({ searchParams }: PageProps<'/'>) {
  const { cidade, bairro } = await searchParams;
  const one = (value: unknown) => (typeof value === 'string' ? value : undefined);
  const session = await getCustomerSession();
  const [promotions, member] = await Promise.all([
    loadHomePromotions(one(cidade), one(bairro)),
    session.status === 'authenticated' ? loadMemberHome() : null,
  ]);
  return <HomeScreen promotions={promotions} member={member} />;
}
