import { isAbsolute } from 'node:path';

import type { SpacesSettings } from '../modules/media/storage/spaces-object-storage.js';

import { z } from 'zod';

import type { WhatsAppSettings } from '../modules/claims/whatsapp-cloud.js';
import type { BrevoSettings } from '../modules/mail/brevo-mailer.js';

/** Ambientes conhecidos. Seeds, reset e transporte de e-mail em arquivo só existem em `development`. */
const appEnvSchema = z.enum(['development', 'test', 'ci', 'staging', 'production']);
type AppEnv = z.infer<typeof appEnvSchema>;

const booleanFromString = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

/**
 * Origem web exata (`http(s)://host[:porta]`) ou scheme de app nativo (`boramarca://`), usado pelo
 * `@better-auth/expo` como `expo-origin` e nos deep links de retorno (ADR 0004). Sem curinga nem caminho.
 */
const APP_SCHEME_ORIGIN = /^[a-z][a-z0-9+.-]*:\/\/$/;

/** Linha vazia no `.env` é o mesmo que ausente. */
const blankAsMissing = (value: unknown) => (value === '' ? undefined : value);
const optionalText = z.preprocess(blankAsMissing, z.string().optional());

const originSchema = z.string().refine((value) => {
  if (APP_SCHEME_ORIGIN.test(value)) {
    return !['http://', 'https://', 'file://', 'javascript://', 'data://'].includes(value);
  }
  try {
    const url = new URL(value);
    return (
      url.origin === value.replace(/\/$/, '') &&
      (url.protocol === 'https:' || url.protocol === 'http:')
    );
  } catch {
    return false;
  }
}, 'origem deve ser esquema://host[:porta] ou scheme de app (ex.: boramarca://), sem caminho nem curinga');

const envSchema = z
  .object({
    APP_ENV: appEnvSchema,
    API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    API_PUBLIC_URL: z.url(),
    /** Domínio do CDN dos derivados públicos de perfis profissionais; sem ele, URL assinada curta. */
    MEDIA_CDN_BASE_URL: z.url().optional(),
    DATABASE_URL: z
      .url()
      .refine((v) => /^postgres(ql)?:\/\//.test(v), 'DATABASE_URL deve ser postgres://'),
    DATABASE_POOL_MAX: z.coerce.number().int().min(1).max(100).default(10),
    BETTER_AUTH_SECRET: z
      .string()
      .min(32, 'BETTER_AUTH_SECRET precisa de pelo menos 32 caracteres'),
    TRUSTED_ORIGINS: z
      .string()
      .default('')
      .transform((raw) =>
        raw
          .split(',')
          .map((item) => item.trim())
          .filter((item) => item.length > 0),
      )
      .pipe(z.array(originSchema)),
    SWAGGER_ENABLED: booleanFromString.optional(),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(10).default(0),
    /** Base dos links enviados por aviso. */
    WEB_PUBLIC_URL: z.url().default('http://localhost:3002'),
    /** Ausente: `inline` em ambiente local e `bullmq` fora dele (ADR 0002). */
    QUEUE_DRIVER: z.enum(['inline', 'bullmq']).optional(),
    REDIS_URL: z
      .url()
      .refine((v) => /^rediss?:\/\//.test(v), 'REDIS_URL deve ser redis:// ou rediss://')
      .optional(),
    QUEUE_PREFIX: z.string().min(1).max(60).default('bora'),
    MAIL_TRANSPORT: z.enum(['file', 'memory', 'brevo']).default('file'),
    MAIL_FILE_DIR: z.string().default('.dev-mailbox'),
    BREVO_API_KEY: optionalText,
    /** Ausente: `file` em ambiente local e `expo` fora dele (ADR 0025). */
    PUSH_DRIVER: z.enum(['expo', 'file']).optional(),
    /** Endereço ↔ ponto (ADR 0028). Ausente: `off` em test/ci e `nominatim` no resto. */
    ADDRESS_LOOKUP: z.enum(['nominatim', 'off']).optional(),
    ADDRESS_LOOKUP_USER_AGENT: z.string().min(3).default('bora-marca/1.0'),
    /** Só quando a conta Expo exige envio autenticado. */
    EXPO_ACCESS_TOKEN: optionalText,
    /** `memory` é o padrão local; `abacatepay` cobra de verdade (ADR 0018). */
    BILLING_PROVIDER: z.enum(['memory', 'abacatepay']).default('memory'),
    ABACATEPAY_API_KEY: optionalText,
    /** Segredo cadastrado no webhook (32+ caracteres), conferido em `X-Webhook-Secret`. */
    ABACATEPAY_WEBHOOK_SECRET: z.preprocess(blankAsMissing, z.string().min(32).optional()),
    /** Chave pública que a AbacatePay publica, para conferir `X-Webhook-Signature` (opcional). */
    ABACATEPAY_WEBHOOK_PUBLIC_KEY: optionalText,
    /** Login com Google; sem os dois, o botão não aparece. */
    GOOGLE_CLIENT_ID: optionalText,
    GOOGLE_CLIENT_SECRET: optionalText,
    MAIL_FROM_EMAIL: z.preprocess(blankAsMissing, z.email().optional()),
    MAIL_FROM_NAME: z.string().min(1).default('Bora Marca'),
    WHATSAPP_ACCESS_TOKEN: optionalText,
    WHATSAPP_PHONE_NUMBER_ID: optionalText,
    WHATSAPP_API_VERSION: z.preprocess(
      blankAsMissing,
      z
        .string()
        .regex(/^v\d+\.\d+$/, 'use o formato v00.0 mostrado no painel da Meta')
        .optional(),
    ),
    WHATSAPP_TEMPLATE_NAME: z.string().min(1).default('bora_marca_verification'),
    WHATSAPP_TEMPLATE_LANGUAGE: z.string().min(2).default('pt_BR'),
    STORAGE_DRIVER: z.enum(['local', 'spaces']).default('local'),
    SPACES_ENDPOINT_HOST: z.preprocess(blankAsMissing, z.string().min(3).optional()),
    SPACES_REGION: z.preprocess(blankAsMissing, z.string().min(2).optional()),
    SPACES_BUCKET: z.preprocess(blankAsMissing, z.string().min(3).optional()),
    SPACES_ACCESS_KEY_ID: z.preprocess(blankAsMissing, z.string().min(3).optional()),
    SPACES_SECRET_ACCESS_KEY: z.preprocess(blankAsMissing, z.string().min(8).optional()),
    STORAGE_LOCAL_DIR: z.string().default('.dev-storage'),
    ADMIN_SESSION_MAX_AGE_SECONDS: z.coerce
      .number()
      .int()
      .min(300)
      .max(60 * 60 * 24)
      .default(60 * 60 * 12),
  })
  .superRefine((env, ctx) => {
    const local = env.APP_ENV === 'development' || env.APP_ENV === 'test' || env.APP_ENV === 'ci';
    if (!local && env.MAIL_TRANSPORT !== 'brevo') {
      ctx.addIssue({
        code: 'custom',
        path: ['MAIL_TRANSPORT'],
        message: `transporte "${env.MAIL_TRANSPORT}" só é permitido em development/test/ci`,
      });
    }
    if (env.MAIL_TRANSPORT === 'brevo') {
      for (const name of ['BREVO_API_KEY', 'MAIL_FROM_EMAIL'] as const) {
        if (!env[name])
          ctx.addIssue({ code: 'custom', path: [name], message: 'obrigatória com brevo' });
      }
    }
    if (env.BILLING_PROVIDER === 'abacatepay') {
      for (const name of ['ABACATEPAY_API_KEY', 'ABACATEPAY_WEBHOOK_SECRET'] as const) {
        if (!env[name])
          ctx.addIssue({ code: 'custom', path: [name], message: 'obrigatória com abacatepay' });
      }
      if (env.APP_ENV === 'production' && env.ABACATEPAY_API_KEY?.startsWith('abc_dev_')) {
        ctx.addIssue({
          code: 'custom',
          path: ['ABACATEPAY_API_KEY'],
          message: 'chave de teste recusada em produção',
        });
      }
    }
    // Sem nenhuma das três o canal fica desligado; com só parte delas é erro de configuração.
    const whatsapp = [
      'WHATSAPP_ACCESS_TOKEN',
      'WHATSAPP_PHONE_NUMBER_ID',
      'WHATSAPP_API_VERSION',
    ] as const;
    if (whatsapp.some((name) => env[name])) {
      for (const name of whatsapp) {
        if (!env[name])
          ctx.addIssue({ code: 'custom', path: [name], message: 'obrigatória para o WhatsApp' });
      }
    }
    if (env.STORAGE_DRIVER === 'spaces') {
      for (const name of [
        'SPACES_ENDPOINT_HOST',
        'SPACES_REGION',
        'SPACES_BUCKET',
        'SPACES_ACCESS_KEY_ID',
        'SPACES_SECRET_ACCESS_KEY',
      ] as const) {
        if (!env[name])
          ctx.addIssue({ code: 'custom', path: [name], message: 'obrigatória com spaces' });
      }
    } else if (!local && !isAbsolute(env.STORAGE_LOCAL_DIR)) {
      // Disco local vale em staging/production (ADR 0022), mas num caminho fixo: um relativo depende da pasta
      // de onde o processo sobe e costuma apontar para dentro do deploy, que é apagado na atualização.
      ctx.addIssue({
        code: 'custom',
        path: ['STORAGE_LOCAL_DIR'],
        message: 'use um caminho absoluto, em volume persistente',
      });
    }
    const driver = env.QUEUE_DRIVER ?? (local ? 'inline' : 'bullmq');
    if (!local && driver === 'inline') {
      ctx.addIssue({
        code: 'custom',
        path: ['QUEUE_DRIVER'],
        message: 'driver "inline" só é permitido em development/test/ci',
      });
    }
    if (driver === 'bullmq' && !env.REDIS_URL) {
      ctx.addIssue({ code: 'custom', path: ['REDIS_URL'], message: 'obrigatória com bullmq' });
    }
    if (!local && !env.API_PUBLIC_URL.startsWith('https://')) {
      ctx.addIssue({
        code: 'custom',
        path: ['API_PUBLIC_URL'],
        message: 'fora de ambiente local a API exige https',
      });
    }
    if (!local && env.BETTER_AUTH_SECRET.startsWith('dev_only')) {
      ctx.addIssue({
        code: 'custom',
        path: ['BETTER_AUTH_SECRET'],
        message: 'segredo de desenvolvimento recusado',
      });
    }
  });

export interface AppConfig {
  readonly appEnv: AppEnv;
  readonly isLocal: boolean;
  readonly port: number;
  readonly publicUrl: string;
  readonly cdnBaseUrl: string | null;
  readonly webUrl: string;
  readonly databaseUrl: string;
  readonly databasePoolMax: number;
  readonly authSecret: string;
  readonly trustedOrigins: readonly string[];
  readonly swaggerEnabled: boolean;
  readonly trustProxyHops: number;
  readonly queue:
    | { readonly driver: 'inline' }
    | { readonly driver: 'bullmq'; readonly redisUrl: string; readonly prefix: string };
  readonly mail:
    | { readonly transport: 'file' | 'memory'; readonly fileDir: string }
    | ({ readonly transport: 'brevo'; readonly fileDir: string } & BrevoSettings);
  readonly push: { readonly driver: 'expo' | 'file'; readonly accessToken: string | null };
  /** `null` sem credenciais da Meta: fora do ambiente local o canal não é oferecido. */
  readonly whatsapp: WhatsAppSettings | null;
  /** `null` sem credenciais do Google. */
  readonly google: { readonly clientId: string; readonly clientSecret: string } | null;
  readonly billing:
    | { readonly provider: 'memory' }
    | {
        readonly provider: 'abacatepay';
        readonly apiKey: string;
        readonly webhookSecret: string;
        readonly webhookPublicKey: string | null;
      };
  readonly storage:
    | { readonly driver: 'local'; readonly localDir: string }
    | { readonly driver: 'spaces'; readonly localDir: string; readonly spaces: SpacesSettings };
  readonly addressLookup: { readonly provider: 'nominatim' | 'off'; readonly userAgent: string };
  readonly adminSessionMaxAgeSeconds: number;
}

export class ConfigError extends Error {
  constructor(readonly issues: readonly string[]) {
    super(`Configuração inválida:\n${issues.map((issue) => `  - ${issue}`).join('\n')}`);
    this.name = 'ConfigError';
  }
}

/** Valida o ambiente. Mensagens citam só o nome da variável, nunca o valor (pode ser segredo). */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    throw new ConfigError(
      parsed.error.issues.map((issue) => `${issue.path.join('.') || '(raiz)'}: ${issue.message}`),
    );
  }
  const e = parsed.data;
  const isLocal = e.APP_ENV === 'development' || e.APP_ENV === 'test' || e.APP_ENV === 'ci';
  return {
    appEnv: e.APP_ENV,
    isLocal,
    port: e.API_PORT,
    publicUrl: e.API_PUBLIC_URL.replace(/\/$/, ''),
    cdnBaseUrl: e.MEDIA_CDN_BASE_URL?.replace(/\/$/, '') ?? null,
    webUrl: e.WEB_PUBLIC_URL.replace(/\/$/, ''),
    databaseUrl: e.DATABASE_URL,
    databasePoolMax: e.DATABASE_POOL_MAX,
    authSecret: e.BETTER_AUTH_SECRET,
    trustedOrigins: e.TRUSTED_ORIGINS,
    swaggerEnabled: e.SWAGGER_ENABLED ?? e.APP_ENV === 'development',
    trustProxyHops: e.TRUST_PROXY_HOPS,
    queue:
      (e.QUEUE_DRIVER ?? (isLocal ? 'inline' : 'bullmq')) === 'bullmq' && e.REDIS_URL
        ? { driver: 'bullmq', redisUrl: e.REDIS_URL, prefix: e.QUEUE_PREFIX }
        : { driver: 'inline' },
    mail:
      e.MAIL_TRANSPORT === 'brevo'
        ? {
            transport: 'brevo',
            fileDir: e.MAIL_FILE_DIR,
            apiKey: e.BREVO_API_KEY ?? '',
            fromEmail: e.MAIL_FROM_EMAIL ?? '',
            fromName: e.MAIL_FROM_NAME,
          }
        : { transport: e.MAIL_TRANSPORT, fileDir: e.MAIL_FILE_DIR },
    addressLookup: {
      provider:
        e.ADDRESS_LOOKUP ?? (e.APP_ENV === 'test' || e.APP_ENV === 'ci' ? 'off' : 'nominatim'),
      userAgent: e.ADDRESS_LOOKUP_USER_AGENT,
    },
    push: {
      driver: e.PUSH_DRIVER ?? (isLocal ? 'file' : 'expo'),
      accessToken: e.EXPO_ACCESS_TOKEN ?? null,
    },
    google:
      e.GOOGLE_CLIENT_ID && e.GOOGLE_CLIENT_SECRET
        ? { clientId: e.GOOGLE_CLIENT_ID, clientSecret: e.GOOGLE_CLIENT_SECRET }
        : null,
    billing:
      e.BILLING_PROVIDER === 'abacatepay' && e.ABACATEPAY_API_KEY && e.ABACATEPAY_WEBHOOK_SECRET
        ? {
            provider: 'abacatepay',
            apiKey: e.ABACATEPAY_API_KEY,
            webhookSecret: e.ABACATEPAY_WEBHOOK_SECRET,
            webhookPublicKey: e.ABACATEPAY_WEBHOOK_PUBLIC_KEY ?? null,
          }
        : { provider: 'memory' },
    whatsapp:
      e.WHATSAPP_ACCESS_TOKEN && e.WHATSAPP_PHONE_NUMBER_ID && e.WHATSAPP_API_VERSION
        ? {
            accessToken: e.WHATSAPP_ACCESS_TOKEN,
            phoneNumberId: e.WHATSAPP_PHONE_NUMBER_ID,
            apiVersion: e.WHATSAPP_API_VERSION,
            templateName: e.WHATSAPP_TEMPLATE_NAME,
            templateLanguage: e.WHATSAPP_TEMPLATE_LANGUAGE,
          }
        : null,
    storage:
      e.STORAGE_DRIVER === 'spaces' &&
      e.SPACES_ENDPOINT_HOST &&
      e.SPACES_REGION &&
      e.SPACES_BUCKET &&
      e.SPACES_ACCESS_KEY_ID &&
      e.SPACES_SECRET_ACCESS_KEY
        ? {
            driver: 'spaces',
            localDir: e.STORAGE_LOCAL_DIR,
            spaces: {
              endpointHost: e.SPACES_ENDPOINT_HOST,
              region: e.SPACES_REGION,
              bucket: e.SPACES_BUCKET,
              accessKeyId: e.SPACES_ACCESS_KEY_ID,
              secretAccessKey: e.SPACES_SECRET_ACCESS_KEY,
            },
          }
        : { driver: 'local', localDir: e.STORAGE_LOCAL_DIR },
    adminSessionMaxAgeSeconds: e.ADMIN_SESSION_MAX_AGE_SECONDS,
  };
}

export const APP_CONFIG = Symbol('APP_CONFIG');
