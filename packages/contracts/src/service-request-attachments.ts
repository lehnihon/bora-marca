import { z } from 'zod';

import { instantSchema, uuidSchema } from './primitives.js';

/** Máximo de fotos privadas por pedido (FR-OPEN-QUOTE-007). */
export const MAX_REQUEST_ATTACHMENTS = 3;

export const requestAttachmentSchema = z.object({
  mediaId: uuidSchema,
  /** URL assinada curta do derivado de leitura. */
  url: z.url(),
  urlExpiresAt: instantSchema,
});
export type RequestAttachment = z.infer<typeof requestAttachmentSchema>;

export const requestAttachmentsSchema = z.object({
  items: z.array(requestAttachmentSchema).max(MAX_REQUEST_ATTACHMENTS),
  /** Só o cliente, antes do aceite, pode incluir ou remover fotos. */
  canEdit: z.boolean(),
});
export type RequestAttachments = z.infer<typeof requestAttachmentsSchema>;

export const addRequestAttachmentSchema = z.strictObject({ mediaId: uuidSchema });
export type AddRequestAttachment = z.infer<typeof addRequestAttachmentSchema>;
