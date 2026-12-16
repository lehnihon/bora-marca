import type { Appointment } from '@bora-marca/contracts';

import { PageHeading } from '../../components/PageHeading';
import { AppointmentList } from './AppointmentList';

export function AppointmentsScreen({ items }: { readonly items: readonly Appointment[] }) {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title="Meus horários" />
      {items.length === 0 ? (
        <p className="text-ink-secondary">Você ainda não pediu nenhum horário.</p>
      ) : (
        <AppointmentList items={items} />
      )}
    </div>
  );
}
