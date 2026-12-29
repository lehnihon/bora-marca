/** Atalho `wa.me` com contexto mínimo (FR-CONTACT-001): abrir não muda estado nem confirma envio. */
export function whatsappUrl(phoneE164: string, businessSlug: string, item?: string): string {
  const text = item
    ? `Olá! Vi “${item}” no catálogo do perfil ${businessSlug} na Bora Marca. Pode me informar o preço?`
    : `Olá! Encontrei o perfil ${businessSlug} na Bora Marca e gostaria de conversar.`;
  return `https://wa.me/${phoneE164.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

/** Conversa sobre um horário ou pedido que já existe; os detalhes se combinam lá. */
export function chatUrl(phoneE164: string, message: string): string {
  return `https://wa.me/${phoneE164.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}

export function localDayTime(at: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).formatToParts(at);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('day')}/${value('month')} às ${value('hour')}:${value('minute')}`;
}
