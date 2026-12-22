import { conflict } from '../../common/errors.js';

export const notReviewable = () => conflict('Esta contratação não pode ser avaliada.');
export const alreadyReviewed = () => conflict('Você já avaliou esta contratação.');
export const editWindowClosed = () => conflict('O prazo para editar a avaliação terminou.');
export const alreadyReported = () => conflict('Você já denunciou esta avaliação.');
export const reportClosed = () => conflict('Esta denúncia já foi decidida.');
export const notAppealable = () => conflict('Esta avaliação não aceita recurso.');
export const appealClosed = () => conflict('Este recurso já foi decidido.');
