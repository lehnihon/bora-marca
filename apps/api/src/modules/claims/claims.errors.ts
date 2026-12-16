import { conflict, DomainError, fieldInvalid } from '../../common/errors.js';

export const alreadyClaimed = () => conflict('Este perfil já tem responsável.');
export const claimInProgress = () =>
  conflict('Já existe uma reivindicação em análise para este perfil.');
export const claimNotActive = () => conflict('Esta reivindicação não aceita mais essa ação.');
export const channelUnavailable = () =>
  fieldInvalid('channel', 'unavailable_channel', 'Este canal não está disponível para o perfil.');
export const tooManyCodes = () =>
  new DomainError('rate_limited', 'Muitos códigos pedidos. Tente novamente mais tarde.');
export const tooManyRequests = () =>
  new DomainError('rate_limited', 'Muitos pedidos. Tente novamente mais tarde.');
export const invalidCode = () =>
  fieldInvalid('code', 'invalid_code', 'Código incorreto ou vencido. Peça um novo se precisar.');
export const invalidEvidence = () =>
  fieldInvalid('evidenceMediaId', 'invalid_evidence', 'Envie o comprovante novamente.');
export const profileHasOwner = () =>
  conflict('Este perfil tem responsável; a remoção é feita por quem o administra.');
export const ownClaim = () => conflict('Você não pode decidir a própria reivindicação.');
export const sendingUnavailable = () =>
  new DomainError('service_unavailable', 'O envio de códigos não está disponível.');
