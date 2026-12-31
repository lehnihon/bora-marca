import { fieldInvalid } from '../../../common/errors.js';

export const unknownNeighborhood = () =>
  fieldInvalid('neighborhoodSlug', 'unknown_neighborhood', 'Bairro desconhecido nesta cidade.');
export const pinRequired = () =>
  fieldInvalid('pin', 'pin_required', 'Marque no mapa onde fica o seu negócio.');
export const impreciseGps = () =>
  fieldInvalid(
    'pin',
    'imprecise_gps',
    'A posição do aparelho veio pouco precisa. Ajuste o ponto no mapa.',
  );
export const pinFarFromNeighborhood = () =>
  fieldInvalid(
    'pin',
    'pin_far_from_neighborhood',
    'O ponto fica longe do bairro escolhido. Confira o bairro ou o ponto.',
  );
