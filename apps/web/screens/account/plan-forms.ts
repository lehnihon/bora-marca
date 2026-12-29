export const formatBrl = (amountMinor: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amountMinor / 100);
