import { Redirect } from 'expo-router';

import { routes } from '../../lib/navigation';

/** Os pedidos de quem compra ficam na Agenda. */
export default function MyOrdersRoute() {
  return <Redirect href={routes.appointments} />;
}
