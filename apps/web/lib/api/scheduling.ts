import 'server-only';

import {
  availabilityExceptionSchema,
  bookingSettingsSchema,
  managedItemSchema,
  managedStaffSchema,
  PAGE_LIMIT_MAX,
  weeklyHoursSchema,
} from '@bora-marca/contracts';

import { guarded } from './business';
import { serverClient } from './server';

const all = `?limit=${String(PAGE_LIMIT_MAX)}`;
const business = (businessId: string) => `/businesses/${encodeURIComponent(businessId)}`;

export function loadStaff(businessId: string) {
  return guarded(async () => {
    const api = await serverClient();
    const { items } = await api.requestPage(
      `${business(businessId)}/staff${all}`,
      managedStaffSchema,
    );
    return { staff: items };
  });
}

/** `staffId` nulo: formulário de cadastro; a lista de serviços já confere o acesso ao negócio. */
export function loadStaffForm(businessId: string, staffId: string | null) {
  return guarded(async () => {
    const api = await serverClient();
    const [{ items }, member] = await Promise.all([
      api.requestPage(`${business(businessId)}/items${all}`, managedItemSchema),
      staffId
        ? api.request(
            `${business(businessId)}/staff/${encodeURIComponent(staffId)}`,
            managedStaffSchema,
          )
        : null,
    ]);
    // Só item de horário marcado entra na agenda de alguém.
    return { services: items.filter((item) => item.action === 'book'), member };
  });
}

export function loadHours(businessId: string, staffId: string | null) {
  return guarded(async () => {
    const api = await serverClient();
    const query = staffId ? `?staffId=${encodeURIComponent(staffId)}` : '';
    const [hours, { items: staff }, { items: blocks }, settings] = await Promise.all([
      api.request(`${business(businessId)}/availability/hours${query}`, weeklyHoursSchema),
      api.requestPage(`${business(businessId)}/staff${all}`, managedStaffSchema),
      api.requestPage(
        `${business(businessId)}/availability/exceptions${all}`,
        availabilityExceptionSchema,
      ),
      api.request(`${business(businessId)}/availability/settings`, bookingSettingsSchema),
    ]);
    return { hours, staff, blocks, settings };
  });
}

export function loadBookingSettings(businessId: string) {
  return guarded(async () => {
    const api = await serverClient();
    const settings = await api.request(
      `${business(businessId)}/availability/settings`,
      bookingSettingsSchema,
    );
    return { settings };
  });
}
