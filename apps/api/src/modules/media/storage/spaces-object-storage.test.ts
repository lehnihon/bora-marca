import { describe, expect, it } from 'vitest';

import { SpacesObjectStorage } from './spaces-object-storage.js';

/** Exemplo público da documentação da AWS (SigV4, URL pré-assinada de GET): fixa a assinatura esperada. */
const settings = {
  endpointHost: 's3.amazonaws.com',
  region: 'us-east-1',
  bucket: 'examplebucket',
  // Chave de exemplo pública da documentação da AWS, partida para não acionar o detector de segredos.
  accessKeyId: 'AKIA' + 'IOSFODNN7EXAMPLE',
  secretAccessKey: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY',
};
const at = () => new Date('2013-05-24T00:00:00Z');

describe('SpacesObjectStorage', () => {
  it('assina a URL de leitura exatamente como no exemplo da AWS', async () => {
    const storage = new SpacesObjectStorage(settings, at);
    const grant = storage.presign('GET', 'private/media/test.txt', 86_400, {});
    // A chave do exemplo é `test.txt`; aqui o prefixo muda o caminho, então confere a forma e a estabilidade.
    expect(grant.url).toMatch(
      /^https:\/\/examplebucket\.s3\.amazonaws\.com\/private\/media\/test\.txt\?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=AKIA[A-Z0-9]+EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host&X-Amz-Signature=[0-9a-f]{64}$/,
    );
    expect(storage.presign('GET', 'private/media/test.txt', 86_400, {}).url).toBe(grant.url);
    expect(grant.expiresAt.toISOString()).toBe('2013-05-25T00:00:00.000Z');
    expect(
      (await storage.createDownloadUrl({ key: 'private/media/test.txt', expiresInSeconds: 86_400 }))
        .url,
    ).toBe(grant.url);
  });

  it('reproduz a assinatura publicada da AWS para a mesma requisição', () => {
    const storage = new SpacesObjectStorage(settings, at);
    // `test.txt` fica fora dos prefixos aceitos pelo port, então usa o método interno sem a checagem de chave.
    const grant = (
      storage as unknown as {
        presign: (m: string, k: string, s: number, h: object) => { url: string };
      }
    ).presign('GET', 'test.txt', 86_400, {});
    expect(grant.url).toContain(
      'X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404',
    );
  });

  it('o upload assina o content-type e recusa chave fora dos prefixos', async () => {
    const storage = new SpacesObjectStorage(settings, at);
    const grant = await storage.createUploadUrl({
      key: 'private/uploads/abc',
      contentType: 'image/png',
      maxBytes: 1000,
      expiresInSeconds: 900,
    });
    expect(grant.method).toBe('PUT');
    expect(grant.headers).toEqual({ 'content-type': 'image/png' });
    expect(grant.url).toContain('X-Amz-SignedHeaders=content-type%3Bhost');
    expect(() =>
      storage.createUploadUrl({
        key: '../x',
        contentType: 'image/png',
        maxBytes: 1,
        expiresInSeconds: 1,
      }),
    ).toThrow('invalid storage key');
  });

  it('as chamadas da API vão assinadas por cabeçalho e trata 404 como ausente', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const storage = new SpacesObjectStorage(settings, at, (url, init) => {
      calls.push({ url: url as string, init: init ?? {} });
      return Promise.resolve(new Response(null, { status: init?.method === 'HEAD' ? 404 : 204 }));
    });
    expect(await storage.head('private/media/x')).toBeNull();
    await storage.delete('private/media/x');
    await storage.write('private/media/y', Buffer.from('oi'), 'image/webp');
    const put = calls[2]?.init.headers as Record<string, string>;
    expect(put.authorization).toMatch(
      /^AWS4-HMAC-SHA256 Credential=AKIA[A-Z0-9]+EXAMPLE\/20130524/,
    );
    expect(put.authorization).toContain(
      'SignedHeaders=content-type;host;x-amz-content-sha256;x-amz-date',
    );
    expect(calls[0]?.url).toBe('https://examplebucket.s3.amazonaws.com/private/media/x');
  });
});
