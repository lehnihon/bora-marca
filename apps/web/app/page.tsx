import type { Metadata } from 'next';

import { HomeScreen } from '../screens/HomeScreen';

export const metadata: Metadata = { title: 'Início' };

export default function HomePage() {
  return <HomeScreen />;
}
