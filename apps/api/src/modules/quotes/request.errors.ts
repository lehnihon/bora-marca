import { conflict, fieldInvalid } from '../../common/errors.js';

export const actionNotAllowed = () => conflict('Esta ação não vale mais para o pedido.');
export const notTakingRequests = () => conflict('Este negócio não está recebendo pedidos seus.');
export const quoteUnavailable = () =>
  conflict('Esta proposta foi substituída, retirada ou venceu. Veja a versão atual.');
export const unknownRequestCategory = () =>
  fieldInvalid('categorySlug', 'unknown_category', 'O negócio não atende essa categoria.');
export const unknownRequestService = () =>
  fieldInvalid('serviceId', 'unknown_service', 'Serviço indisponível para orçamento.');
export const pastDate = (path: string) =>
  fieldInvalid(path, 'past_date', 'Escolha uma data a partir de hoje.');
export const reasonRequired = () => fieldInvalid('reason', 'required', 'Explique o motivo.');
export const unknownNeighborhoodForRequest = () =>
  fieldInvalid('neighborhoodSlug', 'unknown_neighborhood', 'Escolha um bairro da lista.');
export const attachmentsFull = (limit: number) =>
  conflict(`O pedido aceita até ${String(limit)} fotos. Remova uma para enviar outra.`);
export const attachmentNotReady = () =>
  fieldInvalid(
    'mediaId',
    'media_not_ready',
    'A foto ainda não está pronta. Envie outra ou tente de novo.',
  );
