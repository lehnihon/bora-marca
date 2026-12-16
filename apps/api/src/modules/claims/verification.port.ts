import type { VerificationChannel } from '@bora-marca/contracts';

export interface VerificationMessage {
  readonly channel: VerificationChannel;
  readonly destination: string;
  readonly code: string;
}

/**
 * Entrega do código de reivindicação. Nenhum fornecedor foi escolhido (DEP-COMMS-001): os adapters locais só
 * guardam a mensagem, e fora deles o envio responde indisponível. O código nunca vai para log.
 */
export interface VerificationSender {
  send(message: VerificationMessage): Promise<void>;
}

export const VERIFICATION_SENDER = Symbol('VERIFICATION_SENDER');
