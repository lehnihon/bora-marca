import type { notificationType } from '../../database/schema/index.js';

export type AppointmentNotice =
  | 'requested'
  | 'booked'
  | 'confirmed'
  | 'on_the_way'
  | 'started'
  | 'rejected'
  | 'cancelled'
  | 'expired'
  | 'reschedule_proposed'
  | 'rescheduled'
  | 'reschedule_rejected'
  | 'reassigned'
  | 'completed'
  | 'no_show'
  | 'disputed';

export type RequestNotice =
  | 'not_selected'
  | 'created'
  | 'invited'
  | 'quoted'
  | 'accepted'
  | 'declined'
  | 'cancelled'
  | 'expired'
  | 'on_the_way'
  | 'started'
  | 'completed'
  | 'disputed';

export type EntitlementChange = 'activated' | 'renewed' | 'cancelled' | 'expired';

export type OrderNotice =
  | 'created'
  | 'confirmed'
  | 'rejected'
  | 'preparing'
  | 'ready_for_pickup'
  | 'completed'
  | 'cancelled'
  | 'expired'
  | 'disputed';

/** Fatos de domínio publicados na outbox. O payload leva só identificadores. */
export type DomainEvent =
  | {
      readonly type: `appointment.${AppointmentNotice}`;
      readonly appointmentId: string;
      readonly recipientUserId: string;
      readonly audience: 'customer' | 'provider';
      readonly businessName: string;
      readonly cityId: string;
      readonly itemName: string;
      /** Só o primeiro nome: o texto aparece na tela bloqueada. */
      readonly customerName: string;
      /** Horário local do negócio. */
      readonly when: string;
      readonly version: number;
    }
  | {
      readonly type: `quote_request.${RequestNotice}`;
      readonly requestId: string;
      readonly inviteeBusinessId?: string;
      readonly recipientUserId: string;
      readonly businessName: string;
      readonly categoryName: string;
      readonly cityId: string;
      readonly version: number;
    }
  | {
      readonly type: `order.${OrderNotice}`;
      readonly orderId: string;
      readonly orderNumber: string;
      readonly recipientUserId: string;
      readonly businessName: string;
      readonly cityId: string;
      readonly version: number;
    }
  | {
      /** Fato de plano: libera ou retira capacidades (mídia pública Pro). Sem texto de cobrança no payload. */
      readonly type: 'subscription.entitlement_changed';
      readonly subscriptionId: string;
      readonly recipientUserId: string;
      readonly businessId: string | null;
      readonly change: EntitlementChange;
      readonly cityId: null;
      readonly version: number;
    }
  | {
      /** Deslocamento consentido; nunca leva coordenadas. */
      readonly type: 'tracking.arrived' | 'tracking.ended';
      readonly sourceType: 'appointment' | 'service_request';
      readonly sourceId: string;
      readonly recipientUserId: string;
      readonly businessName: string;
      readonly cityId: string;
      readonly version: number;
    }
  | {
      readonly type: 'review.received' | 'review.moderation_updated';
      readonly reviewId: string;
      /** Só tem sentido na moderação. */
      readonly outcome?: 'hidden' | 'restored' | 'upheld';
      /** Onde ler o aviso no app e na web. */
      readonly route: string;
      readonly recipientUserId: string;
      readonly businessName: string;
      readonly cityId: string;
      readonly version: number;
    }
  | {
      readonly type: 'claim.approved' | 'claim.rejected';
      readonly claimId: string;
      readonly recipientUserId: string;
      readonly businessName: string;
      readonly cityId: string;
      /** Distingue decisões repetidas sobre o mesmo claim (recurso). */
      readonly version: number;
    }
  | {
      readonly type: 'business.approved' | 'business.rejected';
      readonly businessId: string;
      readonly recipientUserId: string;
      readonly businessName: string;
      readonly cityId: string;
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
  /** Se o envio só puder ocorrer depois disto, o aviso não é criado. */
  readonly expiresAt?: Date;
  /** A pessoa marcou o horário: o lembrete de última hora sai mesmo no silêncio. */
  readonly ignoreQuietHours?: boolean;
  /** Restringe os canais; ausente usa as preferências. */
  readonly channels?: readonly 'push'[];
}
