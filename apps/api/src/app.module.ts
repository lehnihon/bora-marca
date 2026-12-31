import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { ResponseEnvelopeInterceptor } from './common/response-envelope.interceptor.js';
import type { AppConfig } from './config/env.js';
import { CoreModule, type CoreOverrides } from './core.module.js';
import { DatabaseHealth } from './database/health.js';
import { AdminAlertsController } from './modules/admin/admin-alerts.controller.js';
import { AdminAlertsRepository } from './modules/admin/admin-alerts.repository.js';
import { AdminAlertsService } from './modules/admin/admin-alerts.service.js';
import { AdminRolesController } from './modules/admin/admin-roles.controller.js';
import { AdminRolesService } from './modules/admin/admin-roles.service.js';
import { SessionGuard } from './modules/auth/session.guard.js';
import { AdminClaimsController } from './modules/claims/admin-claims.controller.js';
import { ClaimReviewService } from './modules/claims/claim-review.service.js';
import { BookingAvailability } from './modules/scheduling/bookings/booking-availability.js';
import { AdminBookingRestrictionsController } from './modules/scheduling/bookings/booking-restrictions.controller.js';
import { BookingRestrictions } from './modules/scheduling/bookings/booking-restrictions.js';
import { BookingCart } from './modules/scheduling/bookings/booking-cart.js';
import { BusinessImages } from './modules/businesses/media/business-images.js';
import { BookingViews } from './modules/scheduling/bookings/booking-views.js';
import { DayAvailabilityController } from './modules/scheduling/bookings/day-availability.controller.js';
import { DayAvailabilityService } from './modules/scheduling/bookings/day-availability.service.js';
import { FavoritesController } from './modules/catalog/favorites/favorites.controller.js';
import { FavoritesRepository } from './modules/catalog/favorites/favorites.repository.js';
import { FavoritesService } from './modules/catalog/favorites/favorites.service.js';
import { BookingController } from './modules/scheduling/bookings/booking.controller.js';
import { BookingService } from './modules/scheduling/bookings/booking.service.js';
import { ClaimsController } from './modules/claims/claims.controller.js';
import { ClaimsService } from './modules/claims/claims.service.js';
import {
  AdminProfileRequestsController,
  ProfileRequestsController,
} from './modules/privacy/privacy.controller.js';
import { PrivacyRepository } from './modules/privacy/privacy.repository.js';
import { PublicDataSuppressionGuard } from './modules/privacy/public-data-suppression.guard.js';
import { PrivacyService } from './modules/privacy/privacy.service.js';
import {
  AdminDeliveriesController,
  NotificationsController,
} from './modules/notifications/notifications.controller.js';
import { NotificationsService } from './modules/notifications/notifications.service.js';
import { CitiesController } from './modules/businesses/location/cities.controller.js';
import { NeighborhoodsController } from './modules/businesses/location/neighborhoods.controller.js';
import { BusinessLocationController } from './modules/businesses/location/business-location.controller.js';
import { BusinessLocationRepository } from './modules/businesses/location/business-location.repository.js';
import { AddressLookupService } from './modules/businesses/location/address-lookup.service.js';
import { BusinessLocationService } from './modules/businesses/location/business-location.service.js';
import { RequestAttachmentsController } from './modules/quotes/request-attachments.controller.js';
import { RequestAttachmentsRepository } from './modules/quotes/request-attachments.repository.js';
import { RequestAttachmentsService } from './modules/quotes/request-attachments.service.js';
import { BusinessGalleryController } from './modules/businesses/media/business-gallery.controller.js';
import { ItemPhotosController } from './modules/catalog/photos/catalog-photos.controller.js';
import { CatalogPhotosRepository } from './modules/catalog/photos/catalog-photos.repository.js';
import { CatalogPhotosService } from './modules/catalog/photos/catalog-photos.service.js';
import { BusinessGalleryService } from './modules/businesses/media/business-gallery.service.js';
import { BusinessLogoController } from './modules/businesses/media/business-logo.controller.js';
import { BusinessLogoService } from './modules/businesses/media/business-logo.service.js';
import { BusinessMediaRepository } from './modules/businesses/media/business-media.repository.js';
import { OrderController } from './modules/orders/order.controller.js';
import { OrderService } from './modules/orders/order.service.js';
import {
  AdminTrackingController,
  TrackingController,
} from './modules/tracking/tracking.controller.js';
import { TrackingService } from './modules/tracking/tracking.service.js';
import {
  AdminReviewAppealsController,
  AdminReviewsController,
  ReviewController,
} from './modules/reviews/review.controller.js';
import { AdminDirectoryController } from './modules/admin/admin-directory.controller.js';
import { AdminDirectoryRepository } from './modules/admin/admin-directory.repository.js';
import { AdminDirectoryService } from './modules/admin/admin-directory.service.js';
import { ReviewNotices } from './modules/reviews/review-notices.js';
import { AdminDisputesController } from './modules/disputes/dispute.controller.js';
import { DisputeRepository } from './modules/disputes/dispute.repository.js';
import { DisputeService } from './modules/disputes/dispute.service.js';
import { ReviewRepository } from './modules/reviews/review.repository.js';
import { ReviewService } from './modules/reviews/review.service.js';
import {
  AdminPointsController,
  GamificationController,
} from './modules/gamification/gamification.controller.js';
import { AdminCreditsController, CreditController } from './modules/credits/credit.controller.js';
import {
  AdminPromotionsController,
  PromotionController,
} from './modules/promotions/promotion.controller.js';
import { PromotionService } from './modules/promotions/promotion.service.js';
import {
  AdminPlanPricesController,
  BillingController,
} from './modules/billing/billing.controller.js';
import { AppEventsController } from './modules/events/app-events.controller.js';
import { AppEventsRepository } from './modules/events/app-events.repository.js';
import { AppEventsService } from './modules/events/app-events.service.js';
import {
  AdminSubscriptionsController,
  PlanController,
} from './modules/plans/subscription.controller.js';
import { SubscriptionService } from './modules/plans/subscription.service.js';
import { OpenRequestService } from './modules/quotes/open-request.service.js';
import { OpenRequestController, RequestController } from './modules/quotes/request.controller.js';
import { RequestService } from './modules/quotes/request.service.js';
import {
  AdminBusinessesController,
  RegistrationController,
} from './modules/businesses/management/registration.controller.js';
import { ManagementController } from './modules/businesses/management/management.controller.js';
import { ManagementRepository } from './modules/businesses/management/management.repository.js';
import { RegistrationRepository } from './modules/businesses/management/registration.repository.js';
import { RegistrationService } from './modules/businesses/management/registration.service.js';
import { ManagementService } from './modules/businesses/management/management.service.js';
import { NeighborhoodsService } from './modules/businesses/location/neighborhoods.service.js';
import { BusinessAccess } from './modules/businesses/management/business-access.js';
import { AvailabilityController } from './modules/scheduling/availability.controller.js';
import { AvailabilityRepository } from './modules/scheduling/availability.repository.js';
import { AvailabilityService } from './modules/scheduling/availability.service.js';
import { StaffController } from './modules/scheduling/staff.controller.js';
import { StaffRepository } from './modules/scheduling/staff.repository.js';
import { StaffService } from './modules/scheduling/staff.service.js';
import { ProfilesController } from './modules/catalog/discovery/profiles.controller.js';
import { CategoriesController } from './modules/catalog/discovery/categories.controller.js';
import { DiscoveryController } from './modules/catalog/discovery/discovery.controller.js';
import { DiscoveryRepository } from './modules/catalog/discovery/discovery.repository.js';
import { DiscoveryService } from './modules/catalog/discovery/discovery.service.js';
import { ItemsController } from './modules/catalog/items/items.controller.js';
import { ItemsRepository } from './modules/catalog/items/items.repository.js';
import { ItemsService } from './modules/catalog/items/items.service.js';
import { AuthOptionsController } from './modules/auth/auth-options.controller.js';
import { HealthController } from './modules/health/health.controller.js';
import { MediaController } from './modules/media/media.controller.js';
import { UsersController } from './modules/users/users.controller.js';
import { UsersService } from './modules/users/users.service.js';

/** Camada HTTP: controllers de /api/v1, guard de sessão global, envelope de sucesso e de erro. */
@Module({})
export class AppModule {
  static forRoot(config: AppConfig, overrides: CoreOverrides = {}): DynamicModule {
    return {
      module: AppModule,
      imports: [CoreModule.forRoot(config, overrides)],
      controllers: [
        HealthController,
        AuthOptionsController,
        UsersController,
        AdminRolesController,
        AdminAlertsController,
        MediaController,
        CitiesController,
        NeighborhoodsController,
        CategoriesController,
        ProfilesController,
        DiscoveryController,
        ManagementController,
        RegistrationController,
        AdminBusinessesController,
        BusinessLocationController,
        BusinessLogoController,
        BusinessGalleryController,
        ItemPhotosController,
        RequestAttachmentsController,
        RequestController,
        OpenRequestController,
        OrderController,
        TrackingController,
        AdminTrackingController,
        AdminDirectoryController,
        PlanController,
        GamificationController,
        AdminPointsController,
        CreditController,
        PromotionController,
        AdminPromotionsController,
        AdminCreditsController,
        AdminSubscriptionsController,
        AppEventsController,
        AdminBookingRestrictionsController,
        BillingController,
        AdminPlanPricesController,
        ReviewController,
        AdminReviewsController,
        AdminReviewAppealsController,
        AdminDisputesController,
        StaffController,
        AvailabilityController,
        ItemsController,
        ClaimsController,
        AdminClaimsController,
        ProfileRequestsController,
        AdminProfileRequestsController,
        NotificationsController,
        AdminDeliveriesController,
        BookingController,
        DayAvailabilityController,
        FavoritesController,
      ],
      providers: [
        AdminRolesService,
        AdminAlertsService,
        AdminAlertsRepository,
        BookingAvailability,
        BookingViews,
        BookingCart,
        BusinessImages,
        BookingRestrictions,
        AppEventsRepository,
        AppEventsService,
        BookingService,
        DayAvailabilityService,
        FavoritesRepository,
        FavoritesService,
        RequestService,
        OpenRequestService,
        OrderService,
        TrackingService,
        SubscriptionService,
        PromotionService,
        ReviewRepository,
        DisputeRepository,
        DisputeService,
        ReviewService,
        ReviewNotices,
        AdminDirectoryRepository,
        AdminDirectoryService,
        ClaimsService,
        ClaimReviewService,
        PrivacyRepository,
        PrivacyService,
        PublicDataSuppressionGuard,
        NotificationsService,
        NeighborhoodsService,
        DiscoveryRepository,
        DiscoveryService,
        ManagementRepository,
        ManagementService,
        RegistrationRepository,
        RegistrationService,
        ItemsRepository,
        ItemsService,
        BusinessAccess,
        BusinessLocationRepository,
        BusinessLocationService,
        AddressLookupService,
        BusinessMediaRepository,
        BusinessLogoService,
        BusinessGalleryService,
        CatalogPhotosRepository,
        CatalogPhotosService,
        RequestAttachmentsRepository,
        RequestAttachmentsService,
        StaffRepository,
        AvailabilityRepository,
        StaffService,
        AvailabilityService,
        UsersService,
        DatabaseHealth,
        { provide: APP_GUARD, useClass: SessionGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
      ],
    };
  }
}
