import type { AccountType } from '@bora-marca/contracts';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { LoggerService } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { eq } from 'drizzle-orm';
import request from 'supertest';
import { inject } from 'vitest';

import { loadConfig, type AppConfig } from '../src/config/env.js';
import { DATABASE, type Database } from '../src/database/client.js';
import {
  adminRoleAssignments,
  businesses,
  cities,
  session,
  user,
  creditGrants,
} from '../src/database/schema/index.js';
import { createHttpApp } from '../src/http-app.js';
import { MemoryMailer } from '../src/modules/mail/memory-mailer.js';
import type { NotificationRevalidator } from '../src/modules/notifications/revalidator.js';
import type { Sweep } from '../src/modules/notifications/sweep.js';
import type { AddressLookupPort } from '../src/modules/businesses/location/address-lookup.port.js';
import type { MediaContextResolver } from '../src/modules/media/media-context.port.js';

export const WEB_ORIGIN = 'http://localhost:3001';
export const EVIL_ORIGIN = 'https://evil.example';
/** Scheme do app Expo (`expo-origin` do `@better-auth/expo`). */
export const APP_ORIGIN = 'boramarca://';
export const PASSWORD = 'senha-de-teste-123';

/** Logger que guarda tudo o que a aplicação registraria, para procurar vazamento de segredos. */
export class CapturingLogger implements LoggerService {
  readonly lines: string[] = [];
  private push(level: string, message: unknown, rest: unknown[]) {
    this.lines.push(
      `${level} ${String(message)} ${rest.map((item) => JSON.stringify(item)).join(' ')}`,
    );
  }
  log(message: unknown, ...rest: unknown[]) {
    this.push('log', message, rest);
  }
  error(message: unknown, ...rest: unknown[]) {
    this.push('error', message, rest);
  }
  warn(message: unknown, ...rest: unknown[]) {
    this.push('warn', message, rest);
  }
  debug(message: unknown, ...rest: unknown[]) {
    this.push('debug', message, rest);
  }
  verbose(message: unknown, ...rest: unknown[]) {
    this.push('verbose', message, rest);
  }
}

export function testConfig(overrides: Record<string, string> = {}): AppConfig {
  return loadConfig({
    APP_ENV: 'test',
    API_PUBLIC_URL: 'http://localhost:3000',
    DATABASE_URL: inject('databaseUrl'),
    DATABASE_POOL_MAX: '4',
    BETTER_AUTH_SECRET: `test_secret_${randomBytes(24).toString('hex')}`,
    TRUSTED_ORIGINS: `${WEB_ORIGIN},http://localhost:3002,${APP_ORIGIN}`,
    SWAGGER_ENABLED: 'true',
    // Testes falam com a API como um proxy faria: cada teste usa seu próprio X-Forwarded-For.
    TRUST_PROXY_HOPS: '1',
    MAIL_TRANSPORT: 'memory',
    ...overrides,
  });
}

export interface TestApp {
  readonly app: NestExpressApplication;
  readonly db: Database;
  readonly mailer: MemoryMailer;
  readonly logger: CapturingLogger;
  readonly config: AppConfig;
  close(): Promise<void>;
}

export async function startTestApp(
  overrides: Record<string, string> = {},
  options: {
    mediaContextResolvers?: readonly MediaContextResolver[];
    sweeps?: readonly Sweep[];
    revalidators?: readonly NotificationRevalidator[];
    addressLookup?: AddressLookupPort;
  } = {},
): Promise<TestApp> {
  // Cada app de teste grava mídia numa pasta temporária própria, apagada no close.
  const storageDir = mkdtempSync(join(tmpdir(), 'bora-media-'));
  const config = testConfig({ STORAGE_LOCAL_DIR: storageDir, ...overrides });
  const mailer = new MemoryMailer();
  const logger = new CapturingLogger();
  const app = await createHttpApp(config, {
    mailer,
    logger,
    ...(options.mediaContextResolvers
      ? { mediaContextResolvers: options.mediaContextResolvers }
      : {}),
    ...(options.sweeps ? { sweeps: options.sweeps } : {}),
    ...(options.revalidators ? { revalidators: options.revalidators } : {}),
    ...(options.addressLookup ? { addressLookup: options.addressLookup } : {}),
  });
  return {
    app,
    db: app.get<Database>(DATABASE),
    mailer,
    logger,
    config,
    close: async () => {
      await app.close();
      rmSync(storageDir, { recursive: true, force: true });
    },
  };
}

/** IP sintético único por cliente de teste, para isolar os buckets de rate limit. */
export function uniqueIp(): string {
  const bytes = randomBytes(3);
  return `10.${String(bytes[0])}.${String(bytes[1])}.${String(bytes[2])}`;
}

export type Agent = ReturnType<typeof request.agent>;

/** Cliente com cookie jar, simulando um navegador em `WEB_ORIGIN` atrás de um IP próprio. */
export function browser(t: TestApp, ip = uniqueIp()): Agent {
  return request.agent(t.app.getHttpServer()).set('Origin', WEB_ORIGIN).set('X-Forwarded-For', ip);
}

export const uniqueEmail = (prefix = 'pessoa') => `${prefix}-${randomUUID()}@exemplo.test`;

export function tokenFromUrl(url: string | undefined): string {
  if (!url) throw new Error('mail without action url');
  const parsed = new URL(url);
  const token = parsed.searchParams.get('token') ?? parsed.pathname.split('/').pop();
  if (!token) throw new Error(`no token in ${url}`);
  return token;
}

/** Cadastra, confirma o e-mail pelo link recebido e entra. Devolve o agente autenticado e o id do usuário. */
export async function signUpVerified(
  t: TestApp,
  options: { email?: string; name?: string; agent?: Agent; accountType?: AccountType } = {},
): Promise<{ agent: Agent; email: string; userId: string }> {
  const email = options.email ?? uniqueEmail();
  const agent = options.agent ?? browser(t);
  const signUp = await agent.post('/api/auth/sign-up/email').send({
    email,
    password: PASSWORD,
    name: options.name ?? 'Pessoa de Teste',
    accountType: options.accountType ?? 'customer',
  });
  if (signUp.status !== 200) throw new Error(`sign-up ${String(signUp.status)} ${signUp.text}`);

  const mail = t.mailer.lastTo(email, 'email_verification');
  if (!mail) throw new Error('verification mail not sent');
  const verify = await agent.get(
    `/api/auth/verify-email?token=${encodeURIComponent(tokenFromUrl(mail.actionUrl))}`,
  );
  if (verify.status >= 400) throw new Error(`verify ${String(verify.status)} ${verify.text}`);

  const signIn = await agent.post('/api/auth/sign-in/email').send({ email, password: PASSWORD });
  if (signIn.status !== 200) throw new Error(`sign-in ${String(signIn.status)} ${signIn.text}`);

  const [row] = await t.db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (!row) throw new Error('user not found after sign-up');
  return { agent, email, userId: row.id };
}

export async function grantRoleDirect(
  t: TestApp,
  userId: string,
  role: 'admin' | 'support_agent' | 'moderator',
) {
  await t.db.insert(adminRoleAssignments).values({ userId, role }).onConflictDoNothing();
}

/** Saldo folgado para testes que criam vários pedidos e não tratam de créditos. */
export async function fundCredits(t: TestApp, userId: string) {
  await t.db.insert(creditGrants).values({
    userId,
    source: 'admin_adjustment',
    quantity: 100,
    grantedByUserId: userId,
    reason: 'Saldo de teste.',
    sourceEventKey: 'test:funds',
  });
}

export async function ageSessions(t: TestApp, userId: string, seconds: number) {
  await t.db
    .update(session)
    .set({ createdAt: new Date(Date.now() - seconds * 1000) })
    .where(eq(session.userId, userId));
}

/** Negócio mínimo (com cidade própria) para testes que só precisam de uma FK válida. */
export async function createBusiness(db: Database): Promise<string> {
  const suffix = randomUUID();
  const [city] = await db
    .insert(cities)
    .values({ name: `Cidade ${suffix}`, slug: `cidade-${suffix}` })
    .returning({ id: cities.id });
  if (!city) throw new Error('city not created');
  const [business] = await db
    .insert(businesses)
    .values({ cityId: city.id, name: 'Negócio de Teste', slug: `negocio-${suffix}` })
    .returning({ id: businesses.id });
  if (!business) throw new Error('business not created');
  return business.id;
}
