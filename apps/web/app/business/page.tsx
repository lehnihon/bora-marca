import type { Metadata } from 'next';

import { BusinessScreen } from '../../screens/BusinessScreen';

export const metadata: Metadata = { title: 'Para negócios' };

export default function BusinessPage() {
  return <BusinessScreen />;
}
