import { conflict, fieldInvalid, notFound } from '../../../common/errors.js';

export const logoNotReady = () =>
  fieldInvalid(
    'mediaId',
    'media_not_ready',
    'A imagem ainda não está pronta. Envie outra ou tente de novo.',
  );

export const galleryLimit = (limit: number) =>
  conflict(
    `O plano atual permite até ${String(limit)} imagens de apresentação. Remova uma para enviar outra.`,
  );

export const galleryItemNotFound = () => notFound('Imagem não encontrada neste negócio.');
