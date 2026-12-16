import 'server-only';

import {
  type Agenda,
  agendaSchema,
  type Appointment,
  appointmentSchema,
  type BookingOptions,
  bookingOptionsSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

import { guarded } from './business';
import { serverClient } from './server';

export function loadBookingOptions(slug: string) {
  return guarded(async (): Promise<{ options: BookingOptions }> => {
    const api = await serverClient();
    const path = `/profiles/${encodeURIComponent(slug)}/booking`;
    return { options: await api.request(path, bookingOptionsSchema) };
  });
}

export function loadAppointments() {
  return guarded(async (): Promise<{ items: Appointment[] }> => {
    const api = await serverClient();
    return { items: await api.request('/me/appointments', z.array(appointmentSchema)) };
  });
}

export function loadAppointment(id: string) {
  return guarded(
    async (): Promise<{ appointment: Appointment; options: BookingOptions | null }> => {
      const api = await serverClient();
      const appointment = await api.request(
        `/appointments/${encodeURIComponent(id)}`,
        appointmentSchema,
      );
      // Só quem atende precisa da lista de profissionais; sem ela a troca não aparece.
      const options = appointment.actions.includes('reassign')
        ? await api
            .request(`/profiles/${appointment.businessSlug}/booking`, bookingOptionsSchema)
            .catch(() => null)
        : null;
      return { appointment, options };
    },
  );
}

export function loadAgenda(businessId: string, query: Readonly<Record<string, string>>) {
  return guarded(async (): Promise<{ agenda: Agenda }> => {
    const api = await serverClient();
    const search = new URLSearchParams(query).toString();
    const path = `/me/businesses/${encodeURIComponent(businessId)}/agenda?${search}`;
    return { agenda: await api.request(path, agendaSchema) };
  });
}
