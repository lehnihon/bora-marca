/** Atalho `wa.me` com contexto mínimo (FR-CONTACT-001): abrir não muda estado nem confirma envio. */
export function whatsappUrl(phoneE164: string, businessSlug: string): string {
  const text = `Olá! Encontrei o perfil ${businessSlug} na Bora Marca e gostaria de conversar.`;
  return `https://wa.me/${phoneE164.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
