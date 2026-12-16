import { conflict } from '../../common/errors.js';

export const notRetryable = () => conflict('Só entregas com falha podem ser reenviadas.');
