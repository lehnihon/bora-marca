import { z } from 'zod';

/** O plano profissional exige escolher o negócio; o do cliente não tem campo. */
export const checkoutFormSchema = (professional: boolean) =>
  z.object({
    businessSlug: professional ? z.string().min(1, 'Escolha o negócio.') : z.string(),
  });
export type CheckoutFormValues = z.infer<ReturnType<typeof checkoutFormSchema>>;

export const formatBrl = (amountMinor: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(amountMinor / 100);
