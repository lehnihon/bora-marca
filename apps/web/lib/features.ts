/**
 * Filtro por bairro na busca e nas promoções. Desligado enquanto o produto atende só Socorro, cidade pequena
 * (decisão de 2026-12-22, TASK-037). Religar na expansão; a API e a URL continuam aceitando `neighborhood`.
 */
export const neighborhoodFilterEnabled: boolean = false;
