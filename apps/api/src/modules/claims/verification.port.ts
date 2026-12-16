import type { VerificationChannel } from '@bora-marca/contracts';

export interface VerificationMessage {
  readonly channel: VerificationChannel;
  readonly destination: string;
  readonly code: string;
}

/**
 * Entrega do código de reivindicação: WhatsApp (Meta) e e-mail (Brevo), sem SMS (ADR 0017). Sem credenciais, o
 * ambiente local guarda a mensagem e os demais não oferecem o canal. O código nunca vai para log.
 */
export interface VerificationSender {
  /** Só canais que o ambiente consegue entregar são oferecidos a quem reivindica. */
  supports(channel: VerificationChannel): boolean;
  send(message: VerificationMessage): Promise<void>;
}

export const VERIFICATION_SENDER = Symbol('VERIFICATION_SENDER');
