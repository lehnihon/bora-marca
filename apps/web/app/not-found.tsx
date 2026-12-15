import type { Metadata } from 'next';

import { NotFoundScreen } from '../screens/NotFoundScreen';

export const metadata: Metadata = { title: 'Página não encontrada' };

export default function NotFound() {
  return <NotFoundScreen />;
}
