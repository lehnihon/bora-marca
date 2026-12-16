import { z } from 'zod';

export const signInFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Informe seu e-mail.')
    .pipe(z.email('Informe um e-mail válido, como nome@exemplo.com.')),
  password: z.string().min(1, 'Informe sua senha.'),
});

export type SignInFormValues = z.infer<typeof signInFormSchema>;
