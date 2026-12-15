import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';

import { authOriginCheck, originCheck } from './origin-check.js';

const TRUSTED = ['http://localhost:3002', 'boramarca://'];

function run(
  handler: ReturnType<typeof originCheck>,
  init: { method?: string; headers?: Record<string, string> },
) {
  const headers: Record<string, string> = Object.fromEntries(
    Object.entries(init.headers ?? {}).map(([key, value]) => [key.toLowerCase(), value]),
  );
  const req = {
    method: init.method ?? 'POST',
    headers,
    requestId: 'req-1',
    header: (name: string) => headers[name.toLowerCase()],
  } as unknown as Request;
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const res = { status, setHeader: vi.fn() } as unknown as Response;
  const next = vi.fn() as unknown as NextFunction;
  handler(req, res, next);
  return { req, status, next: next as unknown as ReturnType<typeof vi.fn>, json };
}

describe('origem de clientes nativos (expo-origin)', () => {
  it('/api/v1: mutação com cookie e expo-origin confiável segue; não confiável é recusada', () => {
    const handler = originCheck(TRUSTED);
    expect(
      run(handler, { headers: { cookie: 's=1', 'expo-origin': 'boramarca://' } }).next,
    ).toHaveBeenCalled();
    const evil = run(handler, { headers: { cookie: 's=1', 'expo-origin': 'evil://' } });
    expect(evil.next).not.toHaveBeenCalled();
    expect(evil.status).toHaveBeenCalledWith(403);
  });

  it('scheme confiável cobre o host do Metro em desenvolvimento, mas não outro scheme nem http', () => {
    const handler = originCheck(TRUSTED);
    const dev = run(handler, {
      headers: { cookie: 's=1', 'expo-origin': 'boramarca://192.168.0.10:8081' },
    });
    expect(dev.next).toHaveBeenCalled();
    const prefix = run(handler, { headers: { cookie: 's=1', 'expo-origin': 'boramarcax://' } });
    expect(prefix.next).not.toHaveBeenCalled();
    const web = run(handler, {
      headers: { cookie: 's=1', 'expo-origin': 'http://localhost:9999' },
    });
    expect(web.next).not.toHaveBeenCalled();
    const browserScheme = run(handler, { headers: { cookie: 's=1', origin: 'boramarca://evil' } });
    expect(browserScheme.next).not.toHaveBeenCalled();
  });

  it('/api/v1: Origin de navegador prevalece sobre expo-origin', () => {
    const handler = originCheck(TRUSTED);
    const forged = run(handler, {
      headers: { cookie: 's=1', origin: 'https://evil.example', 'expo-origin': 'boramarca://' },
    });
    expect(forged.next).not.toHaveBeenCalled();
  });

  it('/api/auth: expo-origin confiável vira Origin para a checagem do Better Auth', () => {
    const handler = authOriginCheck(TRUSTED);
    const ok = run(handler, { headers: { cookie: 's=1', 'expo-origin': 'boramarca://' } });
    expect(ok.next).toHaveBeenCalled();
    expect(ok.req.headers.origin).toBe('boramarca://');
    const evil = run(handler, { headers: { cookie: 's=1', 'expo-origin': 'evil://' } });
    expect(evil.next).not.toHaveBeenCalled();
    expect(evil.req.headers.origin).toBeUndefined();
  });

  it('/api/auth: sem Origin, sem expo-origin e com cookie continua recusado', () => {
    const blocked = run(authOriginCheck(TRUSTED), { headers: { cookie: 's=1' } });
    expect(blocked.next).not.toHaveBeenCalled();
    const login = run(authOriginCheck(TRUSTED), { headers: {} });
    expect(login.next).toHaveBeenCalled();
    expect(login.req.headers.origin).toBeUndefined();
  });

  it('métodos seguros não são checados', () => {
    expect(
      run(originCheck(TRUSTED), { method: 'GET', headers: { cookie: 's=1' } }).next,
    ).toHaveBeenCalled();
  });
});
