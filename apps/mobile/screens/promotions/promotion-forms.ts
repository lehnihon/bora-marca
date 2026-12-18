import {
  type CreatePromotion,
  promotionDescriptionSchema,
  promotionTermsSchema,
  promotionTitleSchema,
} from '@bora-marca/contracts';
import { z } from 'zod';

export const promotionFormSchema = z
  .object({
    kind: z.enum(['service', 'product', 'custom']),
    serviceId: z.string(),
    productId: z.string(),
    categorySlug: z.string(),
    title: promotionTitleSchema,
    description: promotionDescriptionSchema,
    offerTerms: z.union([z.literal(''), promotionTermsSchema]),
    durationDays: z.enum(['7', '15', '30']),
  })
  .superRefine((values, ctx) => {
    const need = {
      service: ['serviceId', 'Escolha o serviço.'],
      product: ['productId', 'Escolha o produto.'],
      custom: ['categorySlug', 'Escolha a categoria.'],
    } as const;
    const [field, message] = need[values.kind];
    if (!values[field]) ctx.addIssue({ code: 'custom', path: [field], message });
  });
export type PromotionFormValues = z.infer<typeof promotionFormSchema>;

export const EMPTY_PROMOTION: PromotionFormValues = {
  kind: 'custom',
  serviceId: '',
  productId: '',
  categorySlug: '',
  title: '',
  description: '',
  offerTerms: '',
  durationDays: '7',
};

export function toCreatePromotion(values: PromotionFormValues): CreatePromotion {
  const common = {
    title: values.title,
    description: values.description,
    offerTerms: values.offerTerms || null,
    durationDays: Number(values.durationDays),
  };
  if (values.kind === 'service') return { kind: 'service', serviceId: values.serviceId, ...common };
  if (values.kind === 'product') return { kind: 'product', productId: values.productId, ...common };
  return { kind: 'custom', categorySlug: values.categorySlug, ...common };
}
