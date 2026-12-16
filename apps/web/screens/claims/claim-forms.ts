import {
  type ManualEvidence,
  manualEvidenceSchema,
  profileRequestSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

export const channelLabels = {
  whatsapp: 'WhatsApp',
  sms: 'SMS',
  corporate_email: 'E-mail do negócio',
} as const;

export const statusLabels = {
  started: 'Falta confirmar o vínculo',
  pending_contact_verification: 'Aguardando o código',
  pending_manual_review: 'Em análise pela equipe',
  approved: 'Aprovada',
  rejected: 'Recusada',
  expired: 'Expirada',
  cancelled: 'Cancelada',
} as const;

export const channelFormSchema = z.object({
  channel: z
    .enum(['whatsapp', 'sms', 'corporate_email', ''])
    .refine(Boolean, 'Escolha onde receber.'),
});

export const codeFormSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'O código tem 6 números.'),
});

/** O CNPJ é digitado com ou sem pontuação. */
export const cnpjDigits = (value: string) => value.replace(/[^0-9a-z]/gi, '').toUpperCase();

export const evidenceFormSchema = z.object({
  cnpj: z
    .string()
    .refine(
      (value) => manualEvidenceSchema.shape.cnpj.safeParse(cnpjDigits(value)).success,
      'CNPJ inválido.',
    ),
  note: z.string().trim().min(10, 'Explique seu vínculo em pelo menos 10 caracteres.').max(600),
  evidenceMediaId: z.string().min(1, 'Envie um comprovante.'),
});
export type EvidenceFormValues = z.infer<typeof evidenceFormSchema>;

export const toEvidence = (values: EvidenceFormValues): ManualEvidence => ({
  cnpj: cnpjDigits(values.cnpj),
  note: values.note.trim(),
  evidenceMediaId: values.evidenceMediaId,
});

export const appealFormSchema = z.object({
  reason: z.string().trim().min(10, 'Escreva pelo menos 10 caracteres.').max(600),
});

export const requestFormSchema = z.object({
  type: profileRequestSchema.shape.type.or(z.literal('')).refine(Boolean, 'Escolha o pedido.'),
  contact: profileRequestSchema.shape.contact,
  details: z.string().trim().min(10, 'Conte em pelo menos 10 caracteres.').max(1000),
});
export type RequestFormValues = z.infer<typeof requestFormSchema>;
