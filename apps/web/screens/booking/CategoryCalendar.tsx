'use client';

import { availableDaysSchema } from '@bora-marca/contracts';
import { useRouter } from 'next/navigation';

import { Calendar } from '../../components/Calendar';
import { api } from '../../lib/api/client';
import { bookHref } from './book-params';

/** Calendário da categoria; o dia escolhido segue na URL. */
export function CategoryCalendar({
  citySlug,
  category,
  today,
}: {
  readonly citySlug: string;
  readonly category: string;
  readonly today: string;
}) {
  const router = useRouter();
  return (
    <Calendar
      today={today}
      value={null}
      loadKey={category}
      loadDays={(from, to) =>
        api.request(
          `/cities/${citySlug}/availability/days?category=${encodeURIComponent(category)}&from=${from}&to=${to}`,
          availableDaysSchema,
        )
      }
      onSelect={(date) => {
        router.push(bookHref({ category, date }), { scroll: false });
      }}
    />
  );
}
