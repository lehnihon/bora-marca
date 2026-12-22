import { trackingAccessRequestSchema } from '@bora-marca/contracts';
import { z } from 'zod';

const shape = trackingAccessRequestSchema.shape;

export const accessFormSchema = z.object({
  sourceType: z.enum(['appointment', 'service_request', '']).refine(Boolean, 'Escolha a origem.'),
  sourceId: z.string().trim().pipe(z.uuid('Cole o identificador completo da contratação.')),
  caseReference: shape.caseReference,
  justification: shape.justification,
  minutes: z.enum(['15', '30', '60']),
});
export type AccessFormValues = z.input<typeof accessFormSchema>;

export const toAccessRequest = (values: AccessFormValues) => {
  const { sourceId, minutes, ...rest } = accessFormSchema.parse(values);
  return trackingAccessRequestSchema.parse({
    ...rest,
    sourceId: sourceId.trim(),
    minutes: Number(minutes),
  });
};
