import { redirect } from 'next/navigation';

import { routes } from '../../lib/navigation';

/** Os pedidos de quem compra ficam na Agenda. */
export default function Page() {
  redirect(routes.appointments);
}
