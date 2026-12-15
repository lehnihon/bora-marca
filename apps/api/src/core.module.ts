import {
  type DynamicModule,
  Global,
  Inject,
  Module,
  type OnApplicationShutdown,
} from '@nestjs/common';
import type pg from 'pg';

import { APP_CONFIG, type AppConfig } from './config/env.js';
import { createDatabase, createPool, DATABASE, type Database, PG_POOL } from './database/client.js';
import { AdminRolesRepository } from './modules/admin/admin-roles.repository.js';
import { AuditLogRepository } from './modules/audit/audit-log.repository.js';
import { AUTH, createAuth } from './modules/auth/auth.factory.js';
import { FileMailer } from './modules/mail/file-mailer.js';
import { MAILER, type MailerPort } from './modules/mail/mailer.port.js';
import { MemoryMailer } from './modules/mail/memory-mailer.js';
import { UserConsentsRepository } from './modules/users/user-consents.repository.js';
import { UserProfilesRepository } from './modules/users/user-profiles.repository.js';

export interface CoreOverrides {
  /** Testes injetam o MemoryMailer para ler links de verificação/recuperação. */
  readonly mailer?: MailerPort;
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
          useFactory: (): MailerPort =>
            overrides.mailer ??
            (config.mail.transport === 'memory'
              ? new MemoryMailer()
              : new FileMailer(config.mail.fileDir)),
        },
        UserProfilesRepository,
        UserConsentsRepository,
        AdminRolesRepository,
        AuditLogRepository,
        {
          provide: AUTH,
          inject: [DATABASE, MAILER, UserProfilesRepository],
          useFactory: (db: Database, mailer: MailerPort, profiles: UserProfilesRepository) =>
            createAuth({ config, db, mailer, profiles }),
        },
        PoolCloser,
      ],
      exports: [
        APP_CONFIG,
        PG_POOL,
        DATABASE,
        MAILER,
        AUTH,
        UserProfilesRepository,
        UserConsentsRepository,
        AdminRolesRepository,
        AuditLogRepository,
      ],
    };
  }
}
