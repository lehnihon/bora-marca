import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';

import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import { ResponseEnvelopeInterceptor } from './common/response-envelope.interceptor.js';
import type { AppConfig } from './config/env.js';
import { CoreModule, type CoreOverrides } from './core.module.js';
import { DatabaseHealth } from './database/health.js';
import { AdminRolesController } from './modules/admin/admin-roles.controller.js';
import { AdminRolesService } from './modules/admin/admin-roles.service.js';
import { SessionGuard } from './modules/auth/session.guard.js';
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
      controllers: [HealthController, UsersController, AdminRolesController, MediaController],
      providers: [
        AdminRolesService,
        UsersService,
        DatabaseHealth,
        { provide: APP_GUARD, useClass: SessionGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
        { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
      ],
    };
  }
}
