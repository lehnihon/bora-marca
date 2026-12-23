import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ExpoPushSender } from '../src/modules/notifications/channels.js';

let server: Server;
let url: string;
let reply: { status: number; body: unknown } = { status: 200, body: {} };
let received: { authorization: string | undefined; body: unknown } | null = null;

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk: Buffer) => (raw += chunk.toString()));
    req.on('end', () => {
      received = { authorization: req.headers.authorization, body: JSON.parse(raw) };
      res.writeHead(reply.status, { 'content-type': 'application/json' });
      res.end(JSON.stringify(reply.body));
    });
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  url = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
});

afterAll(() => {
  server.close();
});

const message = {
  notificationId: 'n1',
  token: 'ExponentPushToken[teste]',
  title: 'Novo pedido de orçamento',
  body: 'Há um pedido na sua categoria.',
  route: '/business/1/opportunities',
  idempotencyKey: 'n1:push:t1',
};
const ticket = (error: string) => ({ data: { status: 'error', details: { error } } });

describe('envio pela Expo', () => {
  it('manda título, destino e aviso, com a chave quando houver', async () => {
    reply = { status: 200, body: { data: { status: 'ok', id: 'recibo-1' } } };
    await expect(new ExpoPushSender('segredo', url).send(message)).resolves.toEqual({
      messageId: 'recibo-1',
    });
    expect(received).toMatchObject({
      authorization: 'Bearer segredo',
      body: {
        to: message.token,
        title: message.title,
        data: { route: message.route, notificationId: 'n1' },
      },
    });
  });

  it.each([
    [200, ticket('DeviceNotRegistered'), 'invalid_token', false],
    [200, ticket('MessageRateExceeded'), 'unavailable', true],
    [200, ticket('MessageTooBig'), 'rejected', false],
    [429, {}, 'unavailable', true],
    [503, {}, 'unavailable', true],
    [400, {}, 'rejected', false],
  ])('resposta %s vira %s', async (status, body, code, transient) => {
    reply = { status, body };
    await expect(new ExpoPushSender(null, url).send(message)).rejects.toMatchObject({
      code,
      transient,
    });
  });
});
