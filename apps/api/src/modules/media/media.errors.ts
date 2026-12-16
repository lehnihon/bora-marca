import { conflict, fieldInvalid, notFound } from '../../common/errors.js';

/** Erros de regra do módulo de mídia (ADR 0014): mensagens PT-BR num só lugar. */
export const purposeUnavailable = () =>
  fieldInvalid(
    'purpose',
    'purpose_unavailable',
    'Envio de arquivo para esta finalidade ainda não está disponível',
  );

export const tooManyPendingUploads = () =>
  conflict('Há envios de arquivo pendentes demais. Conclua ou aguarde alguns minutos.');

export const uploadNotReceived = () =>
  conflict('O arquivo ainda não chegou ao armazenamento. Envie de novo e tente concluir.');

export const uploadExpired = () =>
  conflict('O prazo para enviar este arquivo terminou. Comece um novo envio.');

/** Mídia inexistente ou alheia: a resposta não revela qual dos dois. */
export const mediaNotFound = () => notFound('Arquivo não encontrado.');
