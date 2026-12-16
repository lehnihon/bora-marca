import type { notificationType } from '../../database/schema/index.js';

/** Fatos de domínio publicados na outbox. O payload leva só identificadores. */
export type DomainEvent = {
  readonly type: 'claim.approved' | 'claim.rejected';
  readonly claimId: string;
  readonly recipientUserId: string;
  readonly businessName: string;
  readonly cityId: string;
  /** Distingue decisões repetidas sobre o mesmo claim (recurso). */
  readonly version: number;
};

export type NotificationType = (typeof notificationType.enumValues)[number];

export interface NotificationDraft {
  readonly userId: string;
  readonly type: NotificationType;
  readonly critical: boolean;
  readonly title: string;
  readonly body: string;
  readonly data: Record<string, string>;
  readonly cityId: string | null;
  readonly deduplicationKey: string;
  /** Não enviar antes; ausente é agora. */
  readonly scheduledFor?: Date;
}
