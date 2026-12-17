import { z } from 'zod';

import { uuidSchema } from './primitives.js';

/**
 * Evento de produto, lista fechada (ADR 0019). `whatsapp_shortcut_opened` diz só que o atalho foi aberto: não
 * significa mensagem enviada, entregue ou lida, e nunca muda a contratação.
 */
export const appEventRequestSchema = z.strictObject({
  event: z.literal('whatsapp_shortcut_opened'),
  subjectType: z.enum(['appointment', 'service_request', 'order']),
  subjectId: uuidSchema,
});
export type AppEventRequest = z.infer<typeof appEventRequestSchema>;
