import type { notifications } from '../../database/schema/index.js';

export type NotificationRow = typeof notifications.$inferSelect;

/**
 * Antes de cada envio, a task dona do tipo diz se o aviso ainda vale (FR-NOTIFICATION-012): agendamentos
 * (`TASK-008`) e pedidos abertos (`TASK-017`/`TASK-018`) registram os seus.
 */
export interface NotificationRevalidator {
  readonly types: readonly NotificationRow['notificationType'][];
  isStillValid(notification: NotificationRow, now: Date): Promise<boolean>;
}

export const NOTIFICATION_REVALIDATORS = Symbol('NOTIFICATION_REVALIDATORS');
