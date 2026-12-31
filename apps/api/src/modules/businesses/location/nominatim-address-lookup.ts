import { Logger } from '@nestjs/common';

import type { AddressLookupPort, FoundAddress } from './address-lookup.port.js';
import type { GeoPoint } from './geo.js';

/** A política do Nominatim aceita no máximo 1 consulta por segundo para o produto inteiro. */
const MIN_INTERVAL_MS = 1_000;
const TIMEOUT_MS = 4_000;
/** Quem não chegou à vez neste prazo fica sem resposta, e a consulta dele não é feita. */
const MAX_WAIT_MS = 4_000;
/** Depois de uma recusa (429 ou 403), insistir aumenta o risco de bloqueio do IP. */
const BLOCK_PAUSE_MS = 10 * 60_000;
const MAX_CACHED = 500;

interface Options {
  readonly userAgent: string;
  readonly baseUrl?: string;
  readonly minIntervalMs?: number;
  readonly fetch?: typeof fetch;
}

interface NominatimAddress {
  readonly road?: string;
  readonly house_number?: string;
  readonly postcode?: string;
  readonly suburb?: string;
}

/**
 * Nominatim (OpenStreetMap), sem chave. A fila e o cache valem por processo; endereço e coordenada vão só ao
 * fornecedor, sem log. https://operations.osmfoundation.org/policies/nominatim/
 */
export class NominatimAddressLookup implements AddressLookupPort {
  private readonly cache = new Map<string, unknown>();
  private queue: Promise<unknown> = Promise.resolve();
  private lastAt = 0;
  private pausedUntil = 0;
  private readonly logger = new Logger(NominatimAddressLookup.name);

  constructor(private readonly options: Options) {}

  async search({
    street,
    city,
    stateCode,
  }: {
    street: string;
    city: string;
    stateCode: string;
  }): Promise<readonly GeoPoint[]> {
    const body = await this.get('search', {
      street: street.replaceAll(',', ' ').replace(/\s+/g, ' ').trim(),
      city,
      state: stateCode,
      countrycodes: 'br',
      limit: '5',
    });
    if (!Array.isArray(body)) return [];
    return (body as { lat?: string; lon?: string }[])
      .map(({ lat, lon }) => ({ latitude: Number(lat), longitude: Number(lon) }))
      .filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
  }

  async reverse({ latitude, longitude }: GeoPoint): Promise<FoundAddress | null> {
    const body = await this.get('reverse', {
      lat: latitude.toFixed(6),
      lon: longitude.toFixed(6),
      zoom: '18',
      addressdetails: '1',
    });
    const address = (body as { address?: NominatimAddress } | null)?.address;
    if (!address?.road) return null;
    const postalCode = address.postcode?.replace(/\D/g, '') ?? '';
    return {
      road: address.road,
      houseNumber: address.house_number ?? null,
      postalCode: postalCode.length === 8 ? postalCode : null,
      suburb: address.suburb ?? null,
    };
  }

  private async get(path: string, params: Record<string, string>): Promise<unknown> {
    const base = this.options.baseUrl ?? 'https://nominatim.openstreetmap.org';
    const query = new URLSearchParams({ format: 'jsonv2', ...params });
    const url = `${base}/${path}?${query.toString()}`;
    if (this.cache.has(url)) return this.cache.get(url);
    let expired = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const run = this.queue.then(() => {
      if (expired) return null;
      clearTimeout(timer);
      return this.request(url);
    });
    this.queue = run;
    const giveUp = new Promise<null>((resolve) => {
      timer = setTimeout(() => {
        expired = true;
        resolve(null);
      }, MAX_WAIT_MS);
    });
    return Promise.race([run, giveUp]);
  }

  private async request(url: string): Promise<unknown> {
    if (Date.now() < this.pausedUntil) return null;
    const wait = this.lastAt + (this.options.minIntervalMs ?? MIN_INTERVAL_MS) - Date.now();
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    this.lastAt = Date.now();
    try {
      const response = await (this.options.fetch ?? fetch)(url, {
        headers: { 'user-agent': this.options.userAgent, 'accept-language': 'pt-BR' },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (response.status === 429 || response.status === 403) {
        this.pausedUntil = Date.now() + BLOCK_PAUSE_MS;
        this.logger.warn(`Nominatim recusou (${String(response.status)}): consultas pausadas`);
      }
      if (!response.ok) return null;
      const body: unknown = await response.json();
      if (this.cache.size >= MAX_CACHED) {
        this.cache.delete(this.cache.keys().next().value ?? url);
      }
      this.cache.set(url, body);
      return body;
    } catch {
      return null;
    }
  }
}
