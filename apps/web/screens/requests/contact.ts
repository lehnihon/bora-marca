import type { ServiceRequest } from '@bora-marca/contracts';

const HIRED: readonly ServiceRequest['status'][] = ['accepted', 'in_progress', 'completed'];

export type PostAcceptContact =
  | { readonly kind: 'business'; readonly businessSlug: string; readonly businessName: string }
  | { readonly kind: 'customer'; readonly url: string; readonly customerName: string };

/**
 * Contato externo (WhatsApp) só depois do aceite, entre as duas partes da contratação: o cliente abre o atalho do
 * negócio escolhido e o negócio escolhido, o do cliente. Sem chat interno e sem mudar nenhum estado ao abrir.
 */
export function postAcceptContact(item: ServiceRequest): PostAcceptContact | null {
  if (item.acceptedQuoteId === null || !HIRED.includes(item.status)) return null;
  if (item.role === 'customer') {
    return item.businessSlug && item.businessName
      ? { kind: 'business', businessSlug: item.businessSlug, businessName: item.businessName }
      : null;
  }
  if (!item.customerPhone) return null;
  const digits = item.customerPhone.replace(/\D/g, '');
  return digits
    ? { kind: 'customer', url: `https://wa.me/${digits}`, customerName: item.customerName }
    : null;
}
