import {
  type DynamicModule,
  Global,
  Inject,
  Logger,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type pg from 'pg';

import { APP_CONFIG, type AppConfig } from './config/env.js';
import { createDatabase, createPool, DATABASE, type Database, PG_POOL } from './database/client.js';
import { AdminRolesRepository } from './modules/admin/admin-roles.repository.js';
import { AuditLogRepository } from './modules/audit/audit-log.repository.js';
import { AUTH, createAuth } from './modules/auth/auth.factory.js';
import {
  ADDRESS_LOOKUP,
  type AddressLookupPort,
  DisabledAddressLookup,
} from './modules/businesses/location/address-lookup.port.js';
import { NominatimAddressLookup } from './modules/businesses/location/nominatim-address-lookup.js';
import { GEOCODING } from './modules/businesses/location/geocoding.port.js';
import { NeighborhoodGeocoder } from './modules/businesses/location/neighborhood-geocoder.js';
import { NeighborhoodsRepository } from './modules/businesses/location/neighborhoods.repository.js';
import { BrevoMailer } from './modules/mail/brevo-mailer.js';
import { FileMailer } from './modules/mail/file-mailer.js';
import { MAILER, type MailerPort } from './modules/mail/mailer.port.js';
import { MemoryMailer } from './modules/mail/memory-mailer.js';
import { MediaAssetsRepository } from './modules/media/media-assets.repository.js';
import { ClaimDecision } from './modules/claims/claim-decision.js';
import { BusinessLogoResolver } from './modules/businesses/media/business-logo.resolver.js';
import { BusinessAccess } from './modules/businesses/management/business-access.js';
import { ManagementRepository } from './modules/businesses/management/management.repository.js';
import { OrderExpirySweep } from './modules/orders/order-expiry.sweep.js';
import { EntitlementService } from './modules/plans/entitlement.service.js';
import { OpenRequestFanOutSweep } from './modules/quotes/open-request-fanout.sweep.js';
import { TrackingExpirySweep } from './modules/tracking/tracking-expiry.sweep.js';
import { TrackingNotices } from './modules/tracking/tracking-notices.js';
import { TrackingSessions } from './modules/tracking/tracking-sessions.js';
import { TrackingRepository } from './modules/tracking/tracking.repository.js';
import { OrderNotices } from './modules/orders/order-notices.js';
import { OrderRepository } from './modules/orders/order.repository.js';
import { InvitationRepository } from './modules/quotes/invitation.repository.js';
import { RequestExpirySweep } from './modules/quotes/request-expiry.sweep.js';
import { RequestNotices } from './modules/quotes/request-notices.js';
import { RequestRepository } from './modules/quotes/request.repository.js';
import { ClaimEvidenceResolver } from './modules/claims/claim-evidence.resolver.js';
import { ClaimsRepository } from './modules/claims/claims.repository.js';
import {
  VERIFICATION_SENDER,
  type VerificationSender,
} from './modules/claims/verification.port.js';
import {
  FileVerificationSender,
  MemoryVerificationSender,
  ProviderVerificationSender,
} from './modules/claims/verification-senders.js';
import { WhatsAppCloudClient } from './modules/claims/whatsapp-cloud.js';
import {
  MEDIA_CONTEXT_RESOLVERS,
  type MediaContextResolver,
} from './modules/media/media-context.port.js';
import { MediaProcessor } from './modules/media/media-processor.js';
import {
  InlineMediaProcessingQueue,
  MEDIA_PROCESSING_QUEUE,
} from './modules/media/media-queue.port.js';
import { MediaService } from './modules/media/media.service.js';
import { RequestAttachmentResolver } from './modules/quotes/request-attachments.resolver.js';
import { LocalObjectStorage } from './modules/media/storage/local-object-storage.js';
import { SpacesObjectStorage } from './modules/media/storage/spaces-object-storage.js';
import {
  OBJECT_STORAGE,
  type ObjectStoragePort,
} from './modules/media/storage/object-storage.port.js';
import {
  ExpoPushSender,
  FilePushSender,
  MemoryPushSender,
  PUSH_SENDER,
  type PushSender,
} from './modules/notifications/channels.js';
import { DeliveryProcessor } from './modules/notifications/delivery-processor.js';
import { NotificationPipeline } from './modules/notifications/notification-pipeline.js';
import { NotificationsRepository } from './modules/notifications/notifications.repository.js';
import { OutboxDispatcher } from './modules/notifications/outbox-dispatcher.js';
import { OutboxRepository } from './modules/notifications/outbox.repository.js';
import {
  NOTIFICATION_REVALIDATORS,
  type NotificationRevalidator,
} from './modules/notifications/revalidator.js';
import {
  BullMqPipelineQueue,
  PIPELINE_QUEUE,
} from './modules/notifications/queue/pipeline-queue.js';
import { QueueConsumer } from './modules/notifications/queue/queue-consumer.js';
import { type Sweep, SWEEPS } from './modules/notifications/sweep.js';
import { AppointmentNotices } from './modules/scheduling/bookings/appointment-notices.js';
import { BookingRepository } from './modules/scheduling/bookings/booking.repository.js';
import { FollowUpRepository } from './modules/follow-ups/follow-up.repository.js';
import { FollowUpSweep } from './modules/follow-ups/follow-up.sweep.js';
import { ExpirySweep } from './modules/scheduling/bookings/expiry.sweep.js';
import { RetentionRepository } from './modules/retention/retention.repository.js';
import { RetentionService } from './modules/retention/retention.service.js';
import { ReminderRevalidator } from './modules/scheduling/bookings/reminder.revalidator.js';
import { UserConsentsRepository } from './modules/users/user-consents.repository.js';
import { CustomerPhotos } from './modules/users/customer-photos.js';
import { UserProfilesRepository } from './modules/users/user-profiles.repository.js';
import { CreditRechargeSweep } from './modules/credits/credit-recharge.sweep.js';
import { CreditRepository } from './modules/credits/credit.repository.js';
import { CreditService } from './modules/credits/credit.service.js';
import { GamificationRepository } from './modules/gamification/gamification.repository.js';
import { GamificationService } from './modules/gamification/gamification.service.js';
import { PromotionExpirySweep } from './modules/promotions/promotion-expiry.sweep.js';
import { PromotionRepository } from './modules/promotions/promotion.repository.js';
import { AbacatePayPaymentProvider } from './modules/billing/abacatepay-payment-provider.js';
import {
  CDN_PURGE,
  type CdnPurgePort,
  RecordingCdnPurge,
} from './modules/media/public/cdn-purge.port.js';
import { PublicMediaPublisher } from './modules/media/public/public-media.publisher.js';
import { PublicMediaRepository } from './modules/media/public/public-media.repository.js';
import { EntitlementEvents } from './modules/plans/entitlement-events.js';
import { EntitlementSweep } from './modules/plans/entitlement.sweep.js';
import { BillingReconcileSweep } from './modules/billing/billing-reconcile.sweep.js';
import { BillingRepository } from './modules/billing/billing.repository.js';
import { BillingService } from './modules/billing/billing.service.js';
import { MemoryPaymentProvider } from './modules/billing/memory-payment-provider.js';
import {
  PAYMENT_PROVIDER,
  type PaymentProviderPort,
} from './modules/billing/payment-provider.port.js';
import { SubscriptionRepository } from './modules/plans/subscription.repository.js';

export interface CoreOverrides {
  /** Testes injetam o MemoryMailer para ler links de verificação/recuperação. */
  readonly mailer?: MailerPort;
  /** Resolvedores de contexto de mídia; as tasks donas de negócio, solicitação e claim registram os reais. */
  readonly mediaContextResolvers?: readonly MediaContextResolver[];
  /** Testes leem o código de reivindicação pelo `MemoryVerificationSender`. */
  readonly verificationSender?: VerificationSender;
  readonly pushSender?: PushSender;
  /** Testes simulam o fornecedor de endereços: nenhum teste chama a rede. */
  readonly addressLookup?: AddressLookupPort;
  /** Testes injetam o `MemoryPaymentProvider` para ler checkouts e cancelamentos. */
  readonly paymentProvider?: PaymentProviderPort;
  /** Testes leem as chaves purgadas pelo `RecordingCdnPurge`; o adapter real do CDN entra com a conta. */
  readonly cdnPurge?: CdnPurgePort;
  readonly revalidators?: readonly NotificationRevalidator[];
  /** Substitui as tarefas de tempo (testes que adiantam o relógio). */
  readonly sweeps?: readonly Sweep[] | undefined;
}

class PoolCloser implements OnApplicationShutdown {
  constructor(@Inject(PG_POOL) private readonly pool: pg.Pool) {}

  async onApplicationShutdown(): Promise<void> {
    await this.pool.end();
  }
}

/**
 * Infraestrutura e casos de uso compartilhados pela API HTTP (`main.ts`) e pelo worker (`worker.ts`), sem
 * controllers. Nenhum dos dois roda migrations no startup.
 */
@Global()
@Module({})
export class CoreModule {
  static forRoot(config: AppConfig, overrides: CoreOverrides = {}): DynamicModule {
    return {
      module: CoreModule,
      providers: [
        { provide: APP_CONFIG, useValue: config },
        {
          provide: PG_POOL,
          useFactory: () =>
            createPool({ connectionString: config.databaseUrl, max: config.databasePoolMax }),
        },
        {
          provide: DATABASE,
          inject: [PG_POOL],
          useFactory: (pool: pg.Pool) => createDatabase(pool),
        },
        {
          provide: MAILER,
          useFactory: (): MailerPort => {
            if (overrides.mailer) return overrides.mailer;
            if (config.mail.transport === 'brevo') return new BrevoMailer(config.mail);
            return config.mail.transport === 'memory'
              ? new MemoryMailer()
              : new FileMailer(config.mail.fileDir);
          },
        },
        UserProfilesRepository,
        UserConsentsRepository,
        AdminRolesRepository,
        AuditLogRepository,
        NeighborhoodsRepository,
        NeighborhoodGeocoder,
        { provide: GEOCODING, useExisting: NeighborhoodGeocoder },
        {
          provide: ADDRESS_LOOKUP,
          useFactory: (): AddressLookupPort =>
            overrides.addressLookup ??
            (config.addressLookup.provider === 'nominatim'
              ? new NominatimAddressLookup({ userAgent: config.addressLookup.userAgent })
              : new DisabledAddressLookup()),
        },
        {
          provide: OBJECT_STORAGE,
          useFactory: (): ObjectStoragePort =>
            config.storage.driver === 'spaces'
              ? new SpacesObjectStorage(config.storage.spaces)
              : new LocalObjectStorage(
                  config.storage.localDir,
                  config.authSecret,
                  config.publicUrl,
                ),
        },
        OutboxRepository,
        NotificationsRepository,
        {
          provide: PUSH_SENDER,
          useFactory: (): PushSender => {
            if (overrides.pushSender) return overrides.pushSender;
            if (config.mail.transport === 'memory') return new MemoryPushSender();
            return config.push.driver === 'expo'
              ? new ExpoPushSender(config.push.accessToken)
              : new FilePushSender(config.mail.fileDir);
          },
        },
        BookingRepository,
        AppointmentNotices,
        ReminderRevalidator,
        FollowUpRepository,
        FollowUpSweep,
        ExpirySweep,
        RequestRepository,
        InvitationRepository,
        RequestNotices,
        RequestExpirySweep,
        EntitlementService,
        OpenRequestFanOutSweep,
        OrderRepository,
        OrderNotices,
        OrderExpirySweep,
        TrackingRepository,
        TrackingNotices,
        TrackingSessions,
        TrackingExpirySweep,
        SubscriptionRepository,
        BillingRepository,
        BillingService,
        BillingReconcileSweep,
        EntitlementEvents,
        EntitlementSweep,
        PublicMediaRepository,
        PublicMediaPublisher,
        {
          provide: CDN_PURGE,
          useFactory: (): CdnPurgePort => overrides.cdnPurge ?? new RecordingCdnPurge(),
        },
        {
          provide: PAYMENT_PROVIDER,
          useFactory: (): PaymentProviderPort =>
            overrides.paymentProvider ??
            (config.billing.provider === 'abacatepay'
              ? new AbacatePayPaymentProvider(config.billing)
              : new MemoryPaymentProvider()),
        },
        GamificationRepository,
        GamificationService,
        CreditRepository,
        CreditService,
        CreditRechargeSweep,
        PromotionRepository,
        PromotionExpirySweep,
        RetentionRepository,
        RetentionService,
        {
          provide: NOTIFICATION_REVALIDATORS,
          inject: [ReminderRevalidator],
          useFactory: (reminders: ReminderRevalidator): readonly NotificationRevalidator[] => [
            ...(overrides.revalidators ?? []),
            reminders,
          ],
        },
        {
          provide: PIPELINE_QUEUE,
          useFactory: () =>
            config.queue.driver === 'bullmq'
              ? new BullMqPipelineQueue(config.queue.redisUrl, config.queue.prefix)
              : null,
        },
        QueueConsumer,
        {
          provide: SWEEPS,
          inject: [
            ExpirySweep,
            RequestExpirySweep,
            OrderExpirySweep,
            RetentionService,
            CreditRechargeSweep,
            PromotionExpirySweep,
            BillingReconcileSweep,
            EntitlementSweep,
            TrackingExpirySweep,
            FollowUpSweep,
            OpenRequestFanOutSweep,
          ],
          useFactory: (
            expiry: ExpirySweep,
            requests: RequestExpirySweep,
            orders: OrderExpirySweep,
            retention: RetentionService,
            credits: CreditRechargeSweep,
            promotions: PromotionExpirySweep,
            billing: BillingReconcileSweep,
            entitlement: EntitlementSweep,
            tracking: TrackingExpirySweep,
            followUps: FollowUpSweep,
            fanOut: OpenRequestFanOutSweep,
          ) =>
            overrides.sweeps ?? [
              fanOut,
              expiry,
              requests,
              orders,
              retention,
              credits,
              promotions,
              billing,
              entitlement,
              tracking,
              followUps,
            ],
        },
        OutboxDispatcher,
        DeliveryProcessor,
        NotificationPipeline,
        ClaimsRepository,
        ClaimDecision,
        ClaimEvidenceResolver,
        ManagementRepository,
        BusinessAccess,
        BusinessLogoResolver,
        RequestAttachmentResolver,
        CustomerPhotos,
        {
          provide: MEDIA_CONTEXT_RESOLVERS,
          inject: [
            ClaimEvidenceResolver,
            BusinessLogoResolver,
            RequestAttachmentResolver,
            CustomerPhotos,
          ],
          // Os dos testes vêm primeiro e vencem para a mesma finalidade.
          useFactory: (
            claims: ClaimEvidenceResolver,
            logos: BusinessLogoResolver,
            attachments: RequestAttachmentResolver,
            photos: CustomerPhotos,
          ): readonly MediaContextResolver[] => [
            ...(overrides.mediaContextResolvers ?? []),
            claims,
            logos,
            attachments,
            photos,
          ],
        },
        {
          provide: VERIFICATION_SENDER,
          inject: [MAILER],
          useFactory: (mailer: MailerPort): VerificationSender => {
            if (overrides.verificationSender) return overrides.verificationSender;
            const local = !config.isLocal
              ? null
              : config.mail.transport === 'memory'
                ? new MemoryVerificationSender()
                : new FileVerificationSender(config.mail.fileDir);
            // Sem fornecedor configurado, o ambiente local segue guardando a mensagem.
            if (local && !config.whatsapp && config.mail.transport !== 'brevo') return local;
            return new ProviderVerificationSender({
              whatsapp: config.whatsapp ? new WhatsAppCloudClient(config.whatsapp) : null,
              mailer: config.mail.transport === 'brevo' ? mailer : null,
              fallback: local,
            });
          },
        },
        MediaAssetsRepository,
        MediaProcessor,
        {
          provide: MEDIA_PROCESSING_QUEUE,
          inject: [MediaProcessor],
          useFactory: (processor: MediaProcessor) => {
            const logger = new Logger('MediaQueue');
            return new InlineMediaProcessingQueue(
              (mediaId) => processor.process(mediaId),
              (mediaId, error) => {
                logger.error(
                  `media ${mediaId} job failed: ${error instanceof Error ? error.name : 'unknown'}`,
                );
              },
            );
          },
        },
        MediaService,
        {
          provide: AUTH,
          inject: [DATABASE, MAILER, UserProfilesRepository],
          useFactory: (db: Database, mailer: MailerPort, profiles: UserProfilesRepository) =>
            createAuth({ config, db, mailer, profiles }),
        },
        PoolCloser,
      ],
      exports: [
        CustomerPhotos,
        RetentionService,
        APP_CONFIG,
        PG_POOL,
        DATABASE,
        MAILER,
        AUTH,
        BookingRepository,
        AppointmentNotices,
        InvitationRepository,
        RequestRepository,
        RequestNotices,
        OrderRepository,
        TrackingRepository,
        TrackingNotices,
        TrackingSessions,
        SubscriptionRepository,
        EntitlementService,
        BillingService,
        EntitlementEvents,
        PublicMediaPublisher,
        CDN_PURGE,
        PAYMENT_PROVIDER,
        GamificationService,
        CreditService,
        PromotionRepository,
        OrderNotices,
        PIPELINE_QUEUE,
        QueueConsumer,
        OutboxRepository,
        NotificationsRepository,
        PUSH_SENDER,
        OutboxDispatcher,
        DeliveryProcessor,
        NotificationPipeline,
        ClaimsRepository,
        ClaimDecision,
        VERIFICATION_SENDER,
        UserProfilesRepository,
        UserConsentsRepository,
        AdminRolesRepository,
        AuditLogRepository,
        NeighborhoodsRepository,
        NeighborhoodGeocoder,
        GEOCODING,
        ADDRESS_LOOKUP,
        OBJECT_STORAGE,
        MEDIA_PROCESSING_QUEUE,
        MediaAssetsRepository,
        MediaProcessor,
        MediaService,
      ],
    };
  }
}
