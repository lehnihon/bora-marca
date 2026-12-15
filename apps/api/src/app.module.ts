import { type DynamicModule, Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';

import { AllExceptionsFilter } from './common/all-exceptions.filter.js';
import type { AppConfig } from './config/env.js';
import { CoreModule, type CoreOverrides } from './core.module.js';
import { AdminRolesController } from './modules/admin/admin-roles.controller.js';
import { AdminRolesService } from './modules/admin/admin-roles.service.js';
import { SessionGuard } from './modules/auth/session.guard.js';
import { HealthController } from './modules/health/health.controller.js';
import { UsersController } from './modules/users/users.controller.js';

/** Camada HTTP: controllers de /api/v1, guard de sessão global e envelope de erros. */
@Module({})
export class AppModule {
  static forRoot(config: AppConfig, overrides: CoreOverrides = {}): DynamicModule {
    return {
      module: AppModule,
      imports: [CoreModule.forRoot(config, overrides)],
      controllers: [HealthController, UsersController, AdminRolesController],
      providers: [
        AdminRolesService,
        { provide: APP_GUARD, useClass: SessionGuard },
        { provide: APP_FILTER, useClass: AllExceptionsFilter },
      ],
    };
  }
}
