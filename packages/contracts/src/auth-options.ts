import { z } from 'zod';

/** O que a tela de entrada pode oferecer além de e-mail e senha. */
export const authOptionsSchema = z.object({ google: z.boolean() });
export type AuthOptions = z.infer<typeof authOptionsSchema>;
