import { Logger } from '@nestjs/common';
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { APIError, getOAuthState } from 'better-auth/api';

import { CLIENT_IP_HEADER } from '../../common/request-context.js';
import type { AppConfig } from '../../config/env.js';
import type { Database } from '../../database/client.js';
import * as schema from '../../database/schema/index.js';
import type { MailerPort } from '../mail/mailer.port.js';
import type { UserProfilesRepository } from '../users/user-profiles.repository.js';
import { authSchemaOptions, drizzleAdapterBaseOptions } from './auth-options.js';
import { nativeApp } from './native-app.plugin.js';

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Limites por IP em /api/auth/* (NFR-SECURITY-005). Persistidos no banco: valem entre réplicas. */
export const AUTH_RATE_LIMITS = {
  default: { window: MINUTE, max: 60 },
  '/sign-in/email': { window: 15 * MINUTE, max: 10 },
  '/sign-up/email': { window: HOUR, max: 10 },
  '/request-password-reset': { window: HOUR, max: 5 },
  '/reset-password': { window: 15 * MINUTE, max: 10 },
  '/send-verification-email': { window: HOUR, max: 5 },
  '/change-password': { window: 15 * MINUTE, max: 10 },
} as const;

interface AuthDependencies {
  readonly config: AppConfig;
  readonly db: Database;
  readonly mailer: MailerPort;
  readonly profiles: UserProfilesRepository;
}

const logger = new Logger('BetterAuth');

/** Nome vira `display_name` do perfil (1–80 caracteres); validado antes de criar o usuário. */
function assertValidName(name: unknown): void {
  if (typeof name !== 'string' || name.trim().length < 1 || name.trim().length > 80) {
    throw new APIError('BAD_REQUEST', {
      message: 'Nome deve ter entre 1 e 80 caracteres.',
      code: 'INVALID_NAME',
    });
  }
}

/** O produto não tem avatar de usuário (AGENTS §4): `user.image`, que vem do Better Auth, fica sempre nulo. */
function assertNoImage(image: unknown): void {
  if (image !== undefined && image !== null && image !== '') {
    throw new APIError('BAD_REQUEST', {
      message: 'Avatar de usuário não é suportado.',
      code: 'USER_IMAGE_NOT_ALLOWED',
    });
  }
}

export function createAuth({ config, db, mailer, profiles }: AuthDependencies) {
  const { rateLimit: rateLimitSchemaOptions, ...schemaOptions } = authSchemaOptions;

  return betterAuth({
    ...schemaOptions,
    // Só troca de sessão com o app; não altera o schema.
    plugins: [nativeApp()],
    // Conta nova só nasce pelo cadastro, onde a pessoa escolhe o tipo.
    socialProviders: config.google
      ? {
          google: {
            ...config.google,
            disableImplicitSignUp: true,
            prompt: 'select_account' as const,
            // A foto do Google não é guardada (ADR 0023).
            mapProfileToUser: () => ({ image: undefined }),
          },
        }
      : {},
    // Só vincula a uma conta cujo e-mail já foi confirmado aqui.
    account: { accountLinking: { requireLocalEmailVerified: true } },
    appName: 'Bora Marca',
    baseURL: config.publicUrl,
    secret: config.authSecret,
    trustedOrigins: [...config.trustedOrigins],
    database: drizzleAdapter(db, { ...drizzleAdapterBaseOptions, schema }),
    telemetry: { enabled: false },
    logger: {
      level: config.isLocal ? 'warn' : 'error',
      // Só a mensagem: argumentos extras podem carregar request, token ou e-mail.
      log: (level, message) => {
        if (level === 'error') logger.error(message);
        else logger.warn(message);
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: false,
      revokeSessionsOnPasswordReset: true,
      resetPasswordTokenExpiresIn: HOUR,
      sendResetPassword: async ({ user, url }) => {
        await mailer.send({
          kind: 'password_reset',
          to: user.email,
          subject: 'Redefinir sua senha no Bora Marca',
          text: `Recebemos um pedido para redefinir sua senha. O link vale por 1 hora: ${url}\nSe não foi você, ignore esta mensagem.`,
          actionUrl: url,
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      sendOnSignIn: true,
      autoSignInAfterVerification: false,
      expiresIn: DAY,
      sendVerificationEmail: async ({ user, url }) => {
        await mailer.send({
          kind: 'email_verification',
          to: user.email,
          subject: 'Confirme seu e-mail no Bora Marca',
          text: `Confirme seu e-mail para entrar no Bora Marca. O link vale por 24 horas: ${url}`,
          actionUrl: url,
        });
      },
    },
    session: {
      expiresIn: 7 * DAY,
      updateAge: DAY,
      freshAge: DAY,
    },
    rateLimit: {
      ...rateLimitSchemaOptions,
      enabled: true,
      window: AUTH_RATE_LIMITS.default.window,
      max: AUTH_RATE_LIMITS.default.max,
      customRules: {
        '/sign-in/email': AUTH_RATE_LIMITS['/sign-in/email'],
        '/sign-up/email': AUTH_RATE_LIMITS['/sign-up/email'],
        '/request-password-reset': AUTH_RATE_LIMITS['/request-password-reset'],
        '/reset-password': AUTH_RATE_LIMITS['/reset-password'],
        '/send-verification-email': AUTH_RATE_LIMITS['/send-verification-email'],
        '/change-password': AUTH_RATE_LIMITS['/change-password'],
      },
    },
    advanced: {
      useSecureCookies: !config.publicUrl.startsWith('http://'),
      cookiePrefix: 'bora_marca',
      defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' },
      ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            assertValidName(user.name);
            assertNoImage(user.image);
            return Promise.resolve({ data: { ...user, name: user.name.trim(), image: null } });
          },
          after: async (user, context) => {
            // Só o cadastro informa o tipo (no corpo ou, no Google, no estado do OAuth);
            // qualquer outro valor vira conta de cliente.
            const body = context?.body as { accountType?: unknown } | undefined;
            const state: unknown = body?.accountType ? null : await getOAuthState();
            const requested =
              body?.accountType ?? ((state ?? {}) as { accountType?: unknown }).accountType;
            const accountType = requested === 'professional' ? 'professional' : 'customer';
            // Extensão de perfil fica em tabela de aplicação (DATABASE_SCHEMA §2.3); idempotente.
            await profiles.ensureForUser(user.id, user.name, accountType);
          },
        },
        update: {
          before: async (data) => {
            if ('name' in data) assertValidName(data.name);
            if ('image' in data) assertNoImage(data.image);
            return Promise.resolve({ data });
          },
        },
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
export const AUTH = Symbol('AUTH');
