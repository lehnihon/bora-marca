import { eq } from 'drizzle-orm';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { session, user, userProfiles } from '../src/database/schema/index.js';
import { AUTH_RATE_LIMITS } from '../src/modules/auth/auth.factory.js';
import {
  browser,
  APP_ORIGIN,
  EVIL_ORIGIN,
  PASSWORD,
  signUpVerified,
  startTestApp,
  type TestApp,
  tokenFromUrl,
  uniqueEmail,
  uniqueIp,
  WEB_ORIGIN,
} from './helpers.js';

let t: TestApp;
beforeAll(async () => {
  t = await startTestApp();
});
afterAll(async () => {
  await t.close();
});

const cookiesOf = (res: request.Response): string[] => {
  const raw = res.headers['set-cookie'] as string[] | string | undefined;
  return raw === undefined ? [] : Array.isArray(raw) ? raw : [raw];
};

describe('cadastro e verificação de e-mail', () => {
  it('cadastra sem abrir sessão, envia verificação e cria o perfil de aplicação', async () => {
    const email = uniqueEmail();
    const agent = browser(t);
    const res = await agent
      .post('/api/auth/sign-up/email')
      .send({ email, password: PASSWORD, name: '  Ana Teste  ' });

    expect(res.status).toBe(200);
    expect(cookiesOf(res).some((c) => c.includes('session_token'))).toBe(false);
    expect(t.mailer.lastTo(email, 'email_verification')).toBeDefined();

    const [created] = await t.db.select().from(user).where(eq(user.email, email));
    expect(created?.emailVerified).toBe(false);
    expect(created?.image).toBeNull();
    const [profile] = await t.db
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, created?.id ?? ''));
    expect(profile?.displayName).toBe('Ana Teste');
    expect(profile?.timezone).toBe('America/Sao_Paulo');
  });

  it('recusa login antes da verificação do e-mail', async () => {
    const email = uniqueEmail();
    const agent = browser(t);
    await agent
      .post('/api/auth/sign-up/email')
      .send({ email, password: PASSWORD, name: 'Sem Verificar' });
    const res = await agent.post('/api/auth/sign-in/email').send({ email, password: PASSWORD });
    expect(res.status).toBe(403);
    expect(cookiesOf(res).some((c) => c.includes('session_token'))).toBe(false);
  });

  it('não enumera contas: e-mail já cadastrado responde igual a um novo', async () => {
    const { email } = await signUpVerified(t);
    const again = await browser(t)
      .post('/api/auth/sign-up/email')
      .send({ email, password: 'outra-senha-1234', name: 'Outra' });
    const fresh = await browser(t)
      .post('/api/auth/sign-up/email')
      .send({ email: uniqueEmail(), password: 'outra-senha-1234', name: 'Outra' });
    expect(again.status).toBe(fresh.status);
    expect(Object.keys(again.body as object).sort()).toEqual(
      Object.keys(fresh.body as object).sort(),
    );
    const rows = await t.db.select().from(user).where(eq(user.email, email));
    expect(rows).toHaveLength(1);
  });

  it('recusa nome vazio e avatar (user.image) no cadastro', async () => {
    const empty = await browser(t)
      .post('/api/auth/sign-up/email')
      .send({ email: uniqueEmail(), password: PASSWORD, name: '   ' });
    expect(empty.status).toBe(400);
    const email = uniqueEmail();
    const withImage = await browser(t)
      .post('/api/auth/sign-up/email')
      .send({ email, password: PASSWORD, name: 'Com Foto', image: 'https://cdn.example/foto.png' });
    expect(withImage.status).toBe(400);
    expect(await t.db.select().from(user).where(eq(user.email, email))).toHaveLength(0);
  });

  it('exige senha com no mínimo 10 caracteres', async () => {
    const res = await browser(t)
      .post('/api/auth/sign-up/email')
      .send({ email: uniqueEmail(), password: 'curta123', name: 'Curta' });
    expect(res.status).toBe(400);
  });
});

describe('sessão por cookie', () => {
  it('login emite cookie HttpOnly, SameSite=Lax e com prefixo do projeto; /me responde', async () => {
    const email = uniqueEmail();
    const agent = browser(t);
    await agent.post('/api/auth/sign-up/email').send({ email, password: PASSWORD, name: 'Cookie' });
    const mail = t.mailer.lastTo(email, 'email_verification');
    await agent.get(`/api/auth/verify-email?token=${tokenFromUrl(mail?.actionUrl ?? '')}`);
    const res = await agent.post('/api/auth/sign-in/email').send({ email, password: PASSWORD });

    const sessionCookie = cookiesOf(res).find((c) => c.startsWith('bora_marca.session_token='));
    expect(sessionCookie).toBeDefined();
    expect(sessionCookie).toMatch(/HttpOnly/i);
    expect(sessionCookie).toMatch(/SameSite=Lax/i);
    expect(sessionCookie).toMatch(/Path=\//);

    const me = await agent.get('/api/v1/me');
    expect(me.status).toBe(200);
    expect(me.body).toMatchObject({
      data: {
        user: { email, emailVerified: true },
        capabilities: { customer: true, adminRoles: [] },
      },
    });
  });

  it('sob HTTPS o cookie de sessão só trafega cifrado', async () => {
    const secure = await startTestApp({ API_PUBLIC_URL: 'https://api.example.test' });
    try {
      const email = uniqueEmail();
      const agent = browser(secure);
      await agent.post('/api/auth/sign-up/email').send({ email, password: PASSWORD, name: 'Tls' });
      const mail = secure.mailer.lastTo(email, 'email_verification');
      await agent.get(`/api/auth/verify-email?token=${tokenFromUrl(mail?.actionUrl ?? '')}`);
      const res = await agent.post('/api/auth/sign-in/email').send({ email, password: PASSWORD });
      const sessionCookie = cookiesOf(res).find((c) => c.includes('bora_marca.session_token='));
      expect(sessionCookie).toMatch(/^__Secure-/);
      expect(sessionCookie).toMatch(/;\s*Secure/i);
    } finally {
      await secure.close();
    }
  });

  it('logout invalida a sessão', async () => {
    const { agent } = await signUpVerified(t);
    expect((await agent.post('/api/auth/sign-out').send({})).status).toBe(200);
    expect((await agent.get('/api/v1/me')).status).toBe(401);
  });

  it('sessão expirada no servidor é recusada', async () => {
    const { agent, userId } = await signUpVerified(t);
    await t.db
      .update(session)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(session.userId, userId));
    expect((await agent.get('/api/v1/me')).status).toBe(401);
  });

  it('revogar todas as sessões derruba os outros dispositivos', async () => {
    const { agent, email } = await signUpVerified(t);
    const otherDevice = browser(t);
    await otherDevice.post('/api/auth/sign-in/email').send({ email, password: PASSWORD });
    expect((await otherDevice.get('/api/v1/me')).status).toBe(200);

    expect((await agent.post('/api/auth/revoke-sessions').send({})).status).toBe(200);
    expect((await otherDevice.get('/api/v1/me')).status).toBe(401);
    expect((await agent.get('/api/v1/me')).status).toBe(401);
  });

  it('não permite definir avatar depois do cadastro', async () => {
    const { agent, userId } = await signUpVerified(t);
    const res = await agent
      .post('/api/auth/update-user')
      .send({ image: 'https://cdn.example/foto.png' });
    expect(res.status).toBe(400);
    const [row] = await t.db.select({ image: user.image }).from(user).where(eq(user.id, userId));
    expect(row?.image).toBeNull();
  });
});

describe('recuperação de senha', () => {
  it('não revela se o e-mail existe', async () => {
    const unknown = await browser(t)
      .post('/api/auth/request-password-reset')
      .send({ email: uniqueEmail('ninguem'), redirectTo: `${WEB_ORIGIN}/redefinir-senha` });
    const { email } = await signUpVerified(t);
    const known = await browser(t)
      .post('/api/auth/request-password-reset')
      .send({ email, redirectTo: `${WEB_ORIGIN}/redefinir-senha` });
    expect(unknown.status).toBe(200);
    expect(known.status).toBe(200);
    expect(unknown.body).toEqual(known.body);
  });

  it('redefine com token de uso único e revoga as sessões existentes', async () => {
    const { agent, email } = await signUpVerified(t);
    await browser(t)
      .post('/api/auth/request-password-reset')
      .send({ email, redirectTo: `${WEB_ORIGIN}/redefinir-senha` });
    const mail = t.mailer.lastTo(email, 'password_reset');
    expect(mail).toBeDefined();
    const token = tokenFromUrl(mail?.actionUrl ?? '');

    const reset = await browser(t)
      .post('/api/auth/reset-password')
      .send({ token, newPassword: 'nova-senha-segura-1' });
    expect(reset.status).toBe(200);
    expect((await agent.get('/api/v1/me')).status).toBe(401);

    const reuse = await browser(t)
      .post('/api/auth/reset-password')
      .send({ token, newPassword: 'outra-senha-segura-2' });
    expect(reuse.status).toBe(400);

    expect(
      (await browser(t).post('/api/auth/sign-in/email').send({ email, password: PASSWORD })).status,
    ).toBe(401);
    expect(
      (
        await browser(t)
          .post('/api/auth/sign-in/email')
          .send({ email, password: 'nova-senha-segura-1' })
      ).status,
    ).toBe(200);
  });
});

describe('CSRF, CORS e origens', () => {
  it('Better Auth recusa login vindo de origem não confiável', async () => {
    const { email } = await signUpVerified(t);
    const res = await request(t.app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .set('Origin', EVIL_ORIGIN)
      .set('X-Forwarded-For', uniqueIp())
      .send({ email, password: PASSWORD });
    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ error: { code: 'origin_not_allowed' } });
  });

  it('cliente nativo sem Origin e sem cookie continua podendo entrar', async () => {
    const { email } = await signUpVerified(t);
    const res = await request(t.app.getHttpServer())
      .post('/api/auth/sign-in/email')
      .set('X-Forwarded-For', uniqueIp())
      .send({ email, password: PASSWORD });
    expect(res.status).toBe(200);
  });

  it('mutação em /api/auth com cookie e sem Origin é recusada', async () => {
    const { agent } = await signUpVerified(t);
    const res = await agent.post('/api/auth/sign-out').unset('Origin').send({});
    expect(res.status).toBe(403);
  });

  it('mutação em /api/v1 com cookie exige Origin da allowlist', async () => {
    const { agent } = await signUpVerified(t);
    const evil = await agent
      .patch('/api/v1/me/profile')
      .set('Origin', EVIL_ORIGIN)
      .send({ displayName: 'Hack' });
    expect(evil.status).toBe(403);
    expect(evil.body).toMatchObject({ error: { code: 'origin_not_allowed' } });

    const ok = await agent.patch('/api/v1/me/profile').send({ displayName: 'Legítimo' });
    expect(ok.status).toBe(200);
  });

  it('app nativo: sessão por header Cookie + expo-origin confiável; outro scheme é recusado', async () => {
    const { email } = await signUpVerified(t);
    const server = t.app.getHttpServer();
    const signIn = await request(server)
      .post('/api/auth/sign-in/email')
      .set('X-Forwarded-For', uniqueIp())
      .send({ email, password: PASSWORD });
    expect(signIn.status).toBe(200);
    const setCookie = signIn.headers['set-cookie'] as unknown as string[];
    const cookie = setCookie.map((value) => value.split(';')[0]).join('; ');

    const evil = await request(server)
      .patch('/api/v1/me/profile')
      .set('Cookie', cookie)
      .set('expo-origin', 'evil://')
      .send({ displayName: 'Hack' });
    expect(evil.status).toBe(403);

    const ok = await request(server)
      .patch('/api/v1/me/profile')
      .set('Cookie', cookie)
      .set('expo-origin', APP_ORIGIN)
      .send({ displayName: 'Pelo app' });
    expect(ok.status).toBe(200);

    const signOut = await request(server)
      .post('/api/auth/sign-out')
      .set('Cookie', cookie)
      .set('expo-origin', APP_ORIGIN)
      .send({});
    expect(signOut.status).toBe(200);
    const after = await request(server).get('/api/v1/me').set('Cookie', cookie);
    expect(after.status).toBe(401);
  });

  it('CORS só responde a origens da allowlist, com credenciais', async () => {
    const server = t.app.getHttpServer();
    const allowed = await request(server)
      .options('/api/v1/me')
      .set('Origin', WEB_ORIGIN)
      .set('Access-Control-Request-Method', 'PATCH');
    expect(allowed.headers['access-control-allow-origin']).toBe(WEB_ORIGIN);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');

    const denied = await request(server)
      .options('/api/v1/me')
      .set('Origin', EVIL_ORIGIN)
      .set('Access-Control-Request-Method', 'PATCH');
    expect(denied.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('rate limit', () => {
  it(`bloqueia o login após ${String(AUTH_RATE_LIMITS['/sign-in/email'].max)} tentativas por IP, sem afetar outro IP`, async () => {
    const { email } = await signUpVerified(t);
    const ip = uniqueIp();
    const statuses: number[] = [];
    for (let i = 0; i <= AUTH_RATE_LIMITS['/sign-in/email'].max; i += 1) {
      const res = await browser(t, ip)
        .post('/api/auth/sign-in/email')
        .send({ email, password: 'senha-errada-000' });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, -1).every((s) => s === 401)).toBe(true);
    expect(statuses.at(-1)).toBe(429);

    const otherIp = await browser(t)
      .post('/api/auth/sign-in/email')
      .send({ email, password: PASSWORD });
    expect(otherIp.status).toBe(200);
  });

  it('X-Forwarded-For forjado além do proxy confiável não escapa do limite', async () => {
    const { email } = await signUpVerified(t);
    const proxyIp = uniqueIp();
    const statuses: number[] = [];
    for (let i = 0; i <= AUTH_RATE_LIMITS['/sign-in/email'].max; i += 1) {
      // O cliente acrescenta um IP falso diferente a cada vez; com TRUST_PROXY_HOPS=1 vale só o último salto.
      const res = await request(t.app.getHttpServer())
        .post('/api/auth/sign-in/email')
        .set('Origin', WEB_ORIGIN)
        .set('X-Forwarded-For', `${uniqueIp()}, ${proxyIp}`)
        .send({ email, password: 'senha-errada-000' });
      statuses.push(res.status);
    }
    expect(statuses.at(-1)).toBe(429);
  });
});

describe('logs', () => {
  it('não registram senha, token de verificação/recuperação ou cookie de sessão', async () => {
    const { agent, email } = await signUpVerified(t);
    await browser(t)
      .post('/api/auth/request-password-reset')
      .send({ email, redirectTo: `${WEB_ORIGIN}/redefinir-senha` });
    const me = await agent.get('/api/v1/me');
    expect(me.status).toBe(200);

    const secrets = [
      PASSWORD,
      ...t.mailer.sent.map((mail) => tokenFromUrl(mail.actionUrl)),
      ...(await t.db.select({ token: session.token }).from(session)).map((row) => row.token),
    ];
    const output = t.logger.lines.join('\n');
    for (const secret of secrets) expect(output).not.toContain(secret);
  });
});
