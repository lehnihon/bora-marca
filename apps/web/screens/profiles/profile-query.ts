/** O que o endereço pode pedir à página do negócio: a aba aberta e o carrinho já começado. */
export function profileQuery({ tab, items }: { tab?: unknown; items?: unknown }): {
  tab: 'items' | 'reviews' | 'about';
  chosen: string | undefined;
} {
  return {
    // Sem pedido no endereço, abre em "Sobre"; com carrinho começado, nos itens.
    tab:
      tab === 'reviews' || tab === 'about' || tab === 'items'
        ? tab
        : typeof items === 'string'
          ? 'items'
          : 'about',
    chosen: typeof items === 'string' ? items : undefined,
  };
}
