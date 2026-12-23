import { z } from 'zod';

/** Schemas visuais das telas de conta (ADR 0003): mensagens PT-BR com o próximo passo. */
const email = z
  .string()
  .trim()
  .min(1, 'Informe seu e-mail.')
  .pipe(z.email('Informe um e-mail válido, como nome@exemplo.com.'));

export const signInFormSchema = z.object({
  email,
  password: z.string().min(1, 'Informe sua senha.'),
});

export const signUpFormSchema = z.object({
  accountType: z.enum(['customer', 'professional'], {
    error: 'Escolha como você vai usar o Bora Marca.',
  }),
  name: z.string().trim().min(1, 'Informe seu nome.').max(80, 'Use no máximo 80 caracteres.'),
  email,
  password: z
    .string()
    .min(10, 'A senha precisa ter pelo menos 10 caracteres.')
    .max(128, 'A senha pode ter no máximo 128 caracteres.'),
});

export type SignInFormValues = z.infer<typeof signInFormSchema>;
export type SignUpFormValues = z.infer<typeof signUpFormSchema>;
