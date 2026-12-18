import { z } from 'zod';

export const lookupFormSchema = z.object({
  userEmail: z.string().trim().pipe(z.email('Informe um e-mail válido.')),
});
export type LookupFormValues = z.infer<typeof lookupFormSchema>;

export const reversalFormSchema = z.object({
  reason: z.string().trim().min(5, 'Explique o motivo.').max(500, 'Use até 500 caracteres.'),
});
export type ReversalFormValues = z.infer<typeof reversalFormSchema>;
