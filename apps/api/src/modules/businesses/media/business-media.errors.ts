import { fieldInvalid } from '../../../common/errors.js';

export const logoNotReady = () =>
  fieldInvalid(
    'mediaId',
    'media_not_ready',
    'A imagem ainda não está pronta. Envie outra ou tente de novo.',
  );
