/** Atalho `wa.me` com contexto mínimo (FR-CONTACT-001): abrir não muda estado nem confirma envio. */
export function whatsappUrl(phoneE164: string, businessSlug: string, item?: string): string {
  const text = item
    ? `Olá! Vi “${item}” no catálogo do perfil ${businessSlug} na Bora Marca. Pode me informar o preço?`
    : `Olá! Encontrei o perfil ${businessSlug} na Bora Marca e gostaria de conversar.`;
  return `https://wa.me/${phoneE164.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
