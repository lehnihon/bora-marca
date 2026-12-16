import { z } from 'zod';

import { slugSchema } from './location.js';
import { uuidSchema } from './primitives.js';

export const claimStatusSchema = z.enum([
  'started',
  'pending_contact_verification',
  'pending_manual_review',
  'approved',
  'rejected',
  'expired',
  'cancelled',
]);
export type ClaimStatus = z.infer<typeof claimStatusSchema>;

export const verificationChannelSchema = z.enum(['whatsapp', 'sms', 'corporate_email']);
export type VerificationChannel = z.infer<typeof verificationChannelSchema>;

export const claimSchema = z.object({
  id: uuidSchema,
  businessName: z.string(),
  businessSlug: slugSchema,
  status: claimStatusSchema,
  /** Canais possíveis com os contatos comerciais já publicados, sempre mascarados. */
  channels: z.array(
    z.object({ channel: verificationChannelSchema, destinationMasked: z.string() }),
  ),
  pendingCode: z
    .object({
      channel: verificationChannelSchema,
      destinationMasked: z.string(),
      expiresAt: z.iso.datetime(),
      attemptsLeft: z.number().int(),
    })
    .nullable(),
  decisionReason: z.string().nullable(),
  canAppeal: z.boolean(),
  createdAt: z.iso.datetime(),
});
export type Claim = z.infer<typeof claimSchema>;

export const sendClaimCodeSchema = z.object({ channel: verificationChannelSchema });
export type SendClaimCode = z.infer<typeof sendClaimCodeSchema>;

export const verifyClaimCodeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'O código tem 6 números.'),
});
export type VerifyClaimCode = z.infer<typeof verifyClaimCodeSchema>;

/** Aceita o CNPJ numérico e o alfanumérico (letras nas 12 primeiras posições), sem pontuação. */
export function isCnpj(value: string): boolean {
  if (!/^[0-9A-Z]{12}\d{2}$/.test(value) || /^(.)\1+$/.test(value)) return false;
  const check = (length: number) => {
    let weight = length - 7;
    let sum = 0;
    for (let i = 0; i < length; i += 1) {
      sum += (value.charCodeAt(i) - 48) * weight;
      weight = weight === 2 ? 9 : weight - 1;
    }
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(12) === Number(value[12]) && check(13) === Number(value[13]);
}

export const manualEvidenceSchema = z.object({
  cnpj: z.string().refine(isCnpj, 'CNPJ inválido.'),
  note: z.string().trim().min(10).max(600),
  evidenceMediaId: uuidSchema,
});
export type ManualEvidence = z.infer<typeof manualEvidenceSchema>;

export const claimAppealSchema = z.object({ reason: z.string().trim().min(10).max(600) });
export type ClaimAppeal = z.infer<typeof claimAppealSchema>;

export const reviewDecisionSchema = z.object({
  decision: z.enum(['approve', 'reject']),
  reason: z.string().trim().min(5).max(600),
});
export type ReviewDecision = z.infer<typeof reviewDecisionSchema>;

export const adminClaimSchema = z.object({
  id: uuidSchema,
  businessName: z.string(),
  businessSlug: slugSchema,
  status: claimStatusSchema,
  claimantName: z.string(),
  claimantEmail: z.string(),
  appealReason: z.string().nullable(),
  decisionReason: z.string().nullable(),
  createdAt: z.iso.datetime(),
  evidence: z.object({ cnpj: z.string(), note: z.string(), mediaId: uuidSchema }).nullable(),
});
export type AdminClaim = z.infer<typeof adminClaimSchema>;

export const profileRequestTypeSchema = z.enum(['correction', 'public_source_opt_out']);
export type ProfileRequestType = z.infer<typeof profileRequestTypeSchema>;

export const profileRequestSchema = z.object({
  type: profileRequestTypeSchema,
  /** E-mail ou telefone para responder; guardado cifrado. */
  contact: z
    .string()
    .trim()
    .max(160)
    .refine(
      (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) || /^\+?[\d\s()-]{10,20}$/.test(value),
      'Informe um e-mail ou telefone válido.',
    ),
  details: z.string().trim().min(10).max(1000),
});
export type ProfileRequest = z.infer<typeof profileRequestSchema>;

export const profileRequestReceiptSchema = z.object({
  id: uuidSchema,
  dueAt: z.iso.datetime(),
});
export type ProfileRequestReceipt = z.infer<typeof profileRequestReceiptSchema>;

export const privacyRequestStatusSchema = z.enum([
  'received',
  'in_review',
  'awaiting_requester',
  'completed',
  'rejected',
  'cancelled',
]);

export const adminProfileRequestSchema = z.object({
  id: uuidSchema,
  type: profileRequestTypeSchema,
  status: privacyRequestStatusSchema,
  businessName: z.string(),
  businessSlug: slugSchema,
  contact: z.string(),
  details: z.string(),
  requestedAt: z.iso.datetime(),
  dueAt: z.iso.datetime(),
});
export type AdminProfileRequest = z.infer<typeof adminProfileRequestSchema>;
