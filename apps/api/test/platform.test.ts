import { Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { CoreModule } from '../src/core.module.js';
import { DATABASE, type Database } from '../src/database/client.js';
import { MemoryMailer } from '../src/modules/mail/memory-mailer.js';
import { startTestApp, testConfig } from './helpers.js';

describe('Swagger', () => {
  it('publica /api/docs com /api/v1 e sem segredos ou configuração interna', async () => {
    const t = await startTestApp();
    try {
      const res = await request(t.app.getHttpServer()).get('/api/docs/openapi.json');
      expect(res.status).toBe(200);
      const text = JSON.stringify(res.body);
      const paths = Object.keys((res.body as { paths: Record<string, unknown> }).paths);
      expect(paths.every((path) => path.startsWith('/api/v1/'))).toBe(true);
      expect(paths).toContain('/api/v1/me/profile');
      const listing = (
        res.body as {
          paths: Record<
            string,
            { get: { responses: Record<string, { content: Record<string, { schema: unknown }> }> } }
          >;
        }
      ).paths['/api/v1/admin/role-assignments']?.get.responses['200']?.content['application/json']
        ?.schema;
      expect(JSON.stringify(listing)).toMatch(/"data".*"meta".*"page"/);
      expect(text).not.toContain(t.config.authSecret);
      expect(text).not.toContain(t.config.databaseUrl);
      expect(text).not.toMatch(/postgres:\/\//);
    } finally {
      await t.close();
    }
  });

  it('pode ser desabilitado (padrão fora de development)', async () => {
    const t = await startTestApp({ SWAGGER_ENABLED: 'false' });
    try {
      expect((await request(t.app.getHttpServer()).get('/api/docs')).status).toBe(404);
      expect((await request(t.app.getHttpServer()).get('/api/docs/openapi.json')).status).toBe(404);
    } finally {
      await t.close();
    }
  });
});

describe('fronteiras HTTP', () => {
  it('/api/auth/*, /api/v1 e /api/docs têm responsabilidades separadas', async () => {
    const t = await startTestApp();
    try {
      const server = t.app.getHttpServer();
      expect((await request(server).get('/api/auth/ok')).body).toEqual({ ok: true });
      expect((await request(server).get('/api/v1/auth/ok')).status).toBe(404);
      expect((await request(server).get('/api/v1/health')).status).toBe(200);
      const ready = await request(server).get('/api/v1/ready');
      expect(ready.status).toBe(200);
      expect(ready.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
      // Sucesso de /api/v1 sai envelopado; /api/auth/* (Better Auth) mantém o próprio formato.
      expect(ready.body).toMatchObject({
        data: { status: 'ok', service: 'api' },
        meta: { requestId: ready.headers['x-request-id'] },
      });
    } finally {
      await t.close();
    }
  });

  it('corpo grande ou JSON inválido respondem no envelope padrão', async () => {
    const t = await startTestApp();
    try {
      const server = t.app.getHttpServer();
      const bad = await request(server)
        .patch('/api/v1/me/profile')
        .set('content-type', 'application/json')
        .send('{x');
      expect(bad.status).toBe(400);
      expect(bad.body).toMatchObject({ error: { code: 'bad_request' } });
      const big = await request(server)
        .patch('/api/v1/me/profile')
        .send({ displayName: 'x'.repeat(100_000) });
      expect(big.status).toBe(413);
    } finally {
      await t.close();
    }
  });
});

describe('worker', () => {
  it('sobe o contexto compartilhado sem servidor HTTP e encerra liberando o pool', async () => {
    const config = testConfig();

    @Module({ imports: [CoreModule.forRoot(config, { mailer: new MemoryMailer() })] })
    class WorkerTestModule {}

    const ctx = await NestFactory.createApplicationContext(WorkerTestModule, { logger: false });
    const db = ctx.get<Database>(DATABASE);
    expect(await db.execute('select 1 as ok')).toBeDefined();
    await ctx.close();
  });
});
