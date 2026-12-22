import {
  appealReviewSchema,
  reviewReportReasonSchema,
  type ReviewReportReason,
} from '@bora-marca/contracts';
import { z } from 'zod';

export const reviewFormSchema = z.object({
  rating: z.enum(['1', '2', '3', '4', '5', '']).refine(Boolean, 'Escolha uma nota.'),
});
export type ReviewFormValues = z.infer<typeof reviewFormSchema>;

export const toContent = (values: ReviewFormValues) => ({ rating: Number(values.rating) });

export const appealFormSchema = appealReviewSchema;
export type AppealFormValues = z.infer<typeof appealFormSchema>;

export const REPORT_REASONS: Record<ReviewReportReason, string> = {
  spam: 'Propaganda ou repetição',
  offensive: 'Linguagem ofensiva',
  harassment: 'Assédio',
  discrimination: 'Discriminação',
  personal_data: 'Expõe dados pessoais',
  conflict_of_interest: 'Conflito de interesse',
  not_related_to_engagement: 'Não trata do atendimento',
  fake: 'Falsa',
  other: 'Outro motivo',
};

export const reportFormSchema = z.object({
  reason: z.enum([...reviewReportReasonSchema.options, '']).refine(Boolean, 'Escolha o motivo.'),
  details: z
    .string()
    .trim()
    .max(500, 'Use até 500 caracteres.')
    .refine((value) => value === '' || value.length >= 3, 'Escreva um pouco mais ou deixe vazio.'),
});
export type ReportFormValues = z.infer<typeof reportFormSchema>;
