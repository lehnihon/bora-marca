/** Falha de envio a um fornecedor: só o que é transitório é repetido; token inválido é revogado. */
export class DeliveryError extends Error {
  constructor(
    readonly code: 'unavailable' | 'rejected' | 'invalid_token',
    readonly transient: boolean,
  ) {
    super(code);
    this.name = 'DeliveryError';
  }
}
