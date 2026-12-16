import { fieldInvalid } from '../../../common/errors.js';

export const unknownNeighborhood = () =>
  fieldInvalid('neighborhoodSlug', 'unknown_neighborhood', 'Bairro desconhecido nesta cidade.');
export const impreciseGps = () =>
  fieldInvalid(
    'gps',
    'imprecise_gps',
    'A posição do aparelho veio pouco precisa. Tente de novo ao ar livre ou informe só o bairro.',
  );
export const gpsFarFromNeighborhood = () =>
  fieldInvalid(
    'gps',
    'gps_far_from_neighborhood',
    'A posição do aparelho fica longe do bairro escolhido. Confira o bairro.',
  );
