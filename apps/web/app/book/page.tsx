import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { loadBook } from '../../lib/api/book';
import { getCustomerSession } from '../../lib/api/account';
import { routes } from '../../lib/navigation';
import { bookHref, parseBookParams } from '../../screens/booking/book-params';
import { BookScreen } from '../../screens/booking/BookScreen';
import { ServiceUnavailableScreen } from '../../screens/ServiceUnavailableScreen';

export const metadata: Metadata = { title: 'Marcar', robots: { index: false } };

export default async function Page({ searchParams }: PageProps<'/book'>) {
  const params = parseBookParams(await searchParams);
  const session = await getCustomerSession();
  if (session.status === 'anonymous') {
    redirect(`${routes.signIn}?next=${encodeURIComponent(bookHref(params))}`);
  }
  if (session.status === 'unavailable') return <ServiceUnavailableScreen />;
  const data = await loadBook(params);
  if (!data) return <ServiceUnavailableScreen />;
  return <BookScreen params={params} {...data} />;
}
