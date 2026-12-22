import { z } from 'zod';

import { instantSchema, uuidSchema } from './primitives.js';

/** Finalidades de mídia (DATABASE_SCHEMA §4.3). A foto do usuário é privada (ADR 0023); não há foto de review nem comprovante. */
export const mediaPurposeSchema = z.enum([
  'business_logo',
  'business_cover',
  'business_gallery',
  'service_photo',
  'product_photo',
  'request_attachment',
  'claim_evidence',
  'customer_photo',
]);
export type MediaPurpose = z.infer<typeof mediaPurposeSchema>;

export const mediaKindSchema = z.enum(['image', 'audio', 'document']);
export type MediaKind = z.infer<typeof mediaKindSchema>;

/** Somente `ready` pode ser vinculado ou exibido. */
export const mediaStatusSchema = z.enum([
  'pending_upload',
  'processing',
  'ready',
  'rejected',
  'failed',
  'deleted',
]);
export type MediaStatus = z.infer<typeof mediaStatusSchema>;

/** Tipos aceitos no upload. HEIC é convertido no cliente; SVG e GIF são recusados (ADR 0008). */
export const mediaUploadContentTypeSchema = z.enum([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
]);
export type MediaUploadContentType = z.infer<typeof mediaUploadContentTypeSchema>;

const MB = 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export interface MediaPurposeLimits {
  readonly contentTypes: readonly MediaUploadContentType[];
  readonly maxBytes: number;
}

/**
 * Limites por finalidade, iguais no cliente e na API (o cliente informa, a API valida). Valores iniciais do MVP:
 * 10 MB por imagem, 5 MB por foto de solicitação (`FR-REQUEST-002`) e PDF só em evidência de reivindicação.
 * Não há áudio na plataforma (ADR 0021).
 */
export const MEDIA_PURPOSE_LIMITS: Readonly<Record<MediaPurpose, MediaPurposeLimits>> = {
  business_logo: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB },
  business_cover: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB },
  business_gallery: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB },
  service_photo: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB },
  product_photo: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB },
  request_attachment: { contentTypes: IMAGE_TYPES, maxBytes: 5 * MB },
  claim_evidence: { contentTypes: [...IMAGE_TYPES, 'application/pdf'], maxBytes: 10 * MB },
  customer_photo: { contentTypes: IMAGE_TYPES, maxBytes: 5 * MB },
};

export const createMediaUploadRequestSchema = z
  .object({
    purpose: mediaPurposeSchema,
    /** Negócio, solicitação ou reivindicação a que a mídia pertence; quem autoriza é a task dona do contexto. */
    contextId: uuidSchema,
    contentType: mediaUploadContentTypeSchema,
    byteSize: z.int().positive(),
    altText: z.string().trim().max(300).optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const limits = MEDIA_PURPOSE_LIMITS[value.purpose];
    if (!limits.contentTypes.includes(value.contentType)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contentType'],
        message: 'Formato não aceito para esta finalidade',
      });
    }
    if (value.byteSize > limits.maxBytes) {
      ctx.addIssue({
        code: 'custom',
        path: ['byteSize'],
        message: `Arquivo acima de ${String(limits.maxBytes / MB)} MB`,
      });
    }
  });
export type CreateMediaUploadRequest = z.infer<typeof createMediaUploadRequestSchema>;

export const mediaVariantSchema = z.object({
  key: z.string().regex(/^[a-z]+_[0-9]+$/),
  mimeType: z.string(),
  width: z.int().positive().nullable(),
  height: z.int().positive().nullable(),
  byteSize: z.int().positive(),
  /** URL assinada curta; nunca permanente para mídia privada. */
  url: z.url(),
  urlExpiresAt: instantSchema,
});
export type MediaVariant = z.infer<typeof mediaVariantSchema>;

export const mediaAssetSchema = z.object({
  id: uuidSchema,
  purpose: mediaPurposeSchema,
  mediaKind: mediaKindSchema,
  status: mediaStatusSchema,
  mimeType: z.string().nullable(),
  byteSize: z.int().positive().nullable(),
  width: z.int().positive().nullable(),
  height: z.int().positive().nullable(),
  altText: z.string().nullable(),
  /** Código do motivo de rejeição/falha, sem detalhe interno (ex.: `unsupported_format`). */
  failureReason: z.string().nullable(),
  createdAt: instantSchema,
  processedAt: instantSchema.nullable(),
  /** Derivados de imagem; só preenchido em `ready`. */
  variants: z.array(mediaVariantSchema),
  /** Documento validado (PDF de evidência), sem derivados; só em `ready`, por URL assinada curta. */
  document: z.object({ url: z.url(), urlExpiresAt: instantSchema }).nullable(),
});
export type MediaAsset = z.infer<typeof mediaAssetSchema>;

export const mediaUploadIntentSchema = z.object({
  media: mediaAssetSchema,
  upload: z.object({
    method: z.literal('PUT'),
    url: z.url(),
    /** Cabeçalhos que o cliente envia exatamente como vieram (o `content-type` faz parte da assinatura). */
    headers: z.record(z.string(), z.string()),
    expiresAt: instantSchema,
  }),
});
export type MediaUploadIntent = z.infer<typeof mediaUploadIntentSchema>;

/** Fotos de um serviço ou produto (até 5), com URL assinada curta de leitura. */
export const catalogPhotosSchema = z.object({
  items: z.array(z.object({ mediaId: uuidSchema, url: z.url(), altText: z.string().nullable() })),
  used: z.number().int().min(0),
  limit: z.number().int().min(1),
});
export type CatalogPhotos = z.infer<typeof catalogPhotosSchema>;

export const addCatalogPhotoSchema = z.object({
  mediaId: uuidSchema,
  /** Texto alternativo informado por quem enviou; sem ele, o cliente descreve pelo nome. */
  altText: z.string().trim().max(150, 'Use até 150 caracteres.').optional(),
});
export type AddCatalogPhoto = z.infer<typeof addCatalogPhotoSchema>;
