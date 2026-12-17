import { bookingRestrictionRulesSchema } from '@bora-marca/contracts';
import type { Metadata } from 'next';

import { BackofficeFrame } from '../../components/BackofficeFrame';
import { getServerApi } from '../../lib/api/server';
import { requireStaff } from '../../lib/auth/guard';
import { routes } from '../../lib/navigation';
import { BookingRulesScreen } from '../../screens/booking/BookingRulesScreen';

export const metadata: Metadata = { title: 'Regras de reserva' };

export default async function BookingRulesPage() {
  const access = await requireStaff(routes.bookingRules, ['admin']);
  if (access.status !== 'granted') return <BackofficeFrame access={access}>{null}</BackofficeFrame>;
  const initial = await (
    await getServerApi()
  ).request('/admin/booking-restrictions', bookingRestrictionRulesSchema);
  return (
    <BackofficeFrame access={access}>
      <BookingRulesScreen initial={initial} />
    </BackofficeFrame>
  );
}
