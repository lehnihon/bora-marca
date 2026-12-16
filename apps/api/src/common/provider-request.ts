import { DeliveryError } from './delivery-error.js';

export type FetchFn = typeof fetch;

const TIMEOUT_MS = 10_000;

/**
 * POST JSON a um fornecedor externo. O erro nunca carrega corpo, destino nem credencial: só a classe da falha.
 * Rede, tempo esgotado, 429 e 5xx são transitórios; os demais 4xx não adianta repetir.
 */
export async function postJson(
  fetchFn: FetchFn,
  url: string,
  headers: Record<string, string>,
  body: unknown,
): Promise<void> {
  let response: Response;
  try {
    response = await fetchFn(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new DeliveryError('unavailable', true);
  }
  if (response.ok) return;
  const transient = response.status === 429 || response.status >= 500;
  throw new DeliveryError(transient ? 'unavailable' : 'rejected', transient);
}
