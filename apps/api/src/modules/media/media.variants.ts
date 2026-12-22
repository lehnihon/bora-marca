import type { MediaPurpose } from '@bora-marca/contracts';

/** Derivado WebP limitado pelo maior lado, sem upscale (FR-MEDIA-004/005). */
export interface VariantSpec {
  readonly key: string;
  readonly maxSide: number;
}

const LOGO: readonly VariantSpec[] = [
  { key: 'logo_96', maxSide: 96 },
  { key: 'logo_192', maxSide: 192 },
  { key: 'logo_384', maxSide: 384 },
];
const CATALOG: readonly VariantSpec[] = [
  { key: 'thumb_160', maxSide: 160 },
  { key: 'card_480', maxSide: 480 },
  { key: 'detail_960', maxSide: 960 },
];
const REQUEST: readonly VariantSpec[] = [
  { key: 'request_320', maxSide: 320 },
  { key: 'request_720', maxSide: 720 },
  { key: 'request_1280', maxSide: 1280 },
];
const EVIDENCE: readonly VariantSpec[] = [{ key: 'evidence_1600', maxSide: 1600 }];

const AVATAR: readonly VariantSpec[] = [
  { key: 'avatar_96', maxSide: 96 },
  { key: 'avatar_256', maxSide: 256 },
];

/** Variantes de imagem por finalidade (DATABASE_SCHEMA §4.3). PDF não tem derivado: o master é o PDF validado. */
export const IMAGE_VARIANTS: Readonly<Record<MediaPurpose, readonly VariantSpec[]>> = {
  business_logo: LOGO,
  business_cover: CATALOG,
  business_gallery: CATALOG,
  service_photo: CATALOG,
  product_photo: CATALOG,
  request_attachment: REQUEST,
  claim_evidence: EVIDENCE,
  customer_photo: AVATAR,
};

/** Master normalizado: WebP sem metadados, maior lado limitado, também sem upscale. */
export const MASTER_MAX_SIDE = 2560;
/** Proteção contra decompression bomb: imagens acima disso nem são decodificadas. */
export const MAX_INPUT_PIXELS = 40_000_000;
/** Menor lado aceito; abaixo disso a imagem não serve nem para miniatura. */
export const MIN_IMAGE_SIDE = 64;
/** Prazo da URL de upload e da URL assinada de leitura (ADR 0008: curtas). */
export const UPLOAD_URL_TTL_SECONDS = 15 * 60;
export const DOWNLOAD_URL_TTL_SECONDS = 5 * 60;
/** Envios pendentes simultâneos por usuário, para não acumular objetos órfãos. */
export const MAX_PENDING_UPLOADS_PER_USER = 20;
