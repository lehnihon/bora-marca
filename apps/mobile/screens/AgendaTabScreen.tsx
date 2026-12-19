import { useState } from 'react';

import { Segmented } from '../components/Segmented';
import { AppointmentsScreen } from './appointments/AppointmentsScreen';
import { RequestsScreen } from './requests/RequestsScreen';

const OPTIONS = [
  { value: 'appointments', label: 'Horários' },
  { value: 'requests', label: 'Orçamentos' },
] as const;

/** Aba Agenda: horários marcados e pedidos de orçamento no mesmo lugar (DESIGN_SYSTEM §6.3). */
export function AgendaTabScreen() {
  const [view, setView] = useState<'appointments' | 'requests'>('appointments');
  const switcher = (
    <Segmented label="O que ver na agenda" options={OPTIONS} value={view} onChange={setView} />
  );
  return view === 'appointments' ? (
    <AppointmentsScreen top={switcher} />
  ) : (
    <RequestsScreen top={switcher} />
  );
}
