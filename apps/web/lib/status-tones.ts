import type { AppointmentStatus, OrderStatus, ServiceRequestStatus } from '@bora-marca/contracts';

export type BadgeTone = 'info' | 'success' | 'warning' | 'error';

/** Só a cor do selo; o texto do estado vem sempre junto. */
export const appointmentTone = (status: AppointmentStatus): BadgeTone =>
  (
    ({
      pending_provider: 'info',
      confirmed: 'success',
      on_the_way: 'info',
      in_progress: 'info',
      completed: 'success',
      rejected: 'error',
      cancelled: 'error',
      expired: 'warning',
      no_show: 'warning',
    }) as const
  )[status];

export const orderTone = (status: OrderStatus): BadgeTone =>
  (
    ({
      pending_provider: 'info',
      confirmed: 'success',
      preparing: 'info',
      ready_for_pickup: 'success',
      ready_for_delivery: 'success',
      out_for_delivery: 'info',
      completed: 'success',
      rejected: 'error',
      cancelled: 'error',
      expired: 'warning',
    }) as const
  )[status];

export const requestTone = (status: ServiceRequestStatus): BadgeTone =>
  (
    ({
      submitted: 'info',
      viewed: 'info',
      quoted: 'warning',
      accepted: 'success',
      in_progress: 'info',
      completed: 'success',
      declined: 'error',
      cancelled: 'error',
      expired: 'warning',
    }) as const
  )[status];
