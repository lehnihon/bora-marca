import type { GeoPoint } from './geo.js';

export const ADDRESS_LOOKUP = Symbol('ADDRESS_LOOKUP');

export interface FoundAddress {
  readonly road: string;
  readonly houseNumber: string | null;
  readonly postalCode: string | null;
  readonly suburb: string | null;
}

/**
 * Consulta de endereço em fornecedor externo, nos dois sentidos (ADR 0028). `null` quando não acha ou o
 * fornecedor falha: a pessoa marca o ponto e digita o endereço, como sem a consulta.
 */
export interface AddressLookupPort {
  /** Candidatos em ordem de relevância: ruas de mesmo nome em outras cidades também podem vir. */
  search(query: {
    readonly street: string;
    readonly city: string;
    readonly stateCode: string;
  }): Promise<readonly GeoPoint[]>;
  reverse(point: GeoPoint): Promise<FoundAddress | null>;
}

/** Consulta desligada por configuração. */
export class DisabledAddressLookup implements AddressLookupPort {
  search(): Promise<readonly GeoPoint[]> {
    return Promise.resolve([]);
  }

  reverse(): Promise<null> {
    return Promise.resolve(null);
  }
}
