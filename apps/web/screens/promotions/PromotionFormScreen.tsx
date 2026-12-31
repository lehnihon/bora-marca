'use client';

import {
  type CreditBalance,
  type ManagedItem,
  PROMOTION_ACTIVE_LIMIT,
  promotionSchema,
  type ServiceCategory,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { NoCreditsNotice } from '../../components/CreditStatus';
import { DetailCard } from '../../components/Detail';
import {
  Form,
  RadioGroupField,
  SelectField,
  TextareaField,
  TextField,
} from '../../components/form';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { toast } from '../../lib/toast';
import {
  promotionFormSchema,
  type PromotionFormValues,
  toCreatePromotion,
} from './promotion-forms';

/** Publicação de uma promoção; ao publicar, volta para a lista. */
export function PromotionFormScreen({
  businessId,
  live,
  items,
  categories,
  credits,
}: {
  readonly businessId: string;
  /** Promoções do negócio no ar agora. */
  readonly live: number;
  readonly items: readonly ManagedItem[];
  readonly categories: readonly ServiceCategory[];
  readonly credits: CreditBalance | null;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<PromotionFormValues>({
      initialValues: {
        kind: 'custom',
        itemId: '',
        categorySlug: '',
        title: '',
        description: '',
        offerTerms: '',
        durationDays: '7',
      },
      validation: { resolver: zodResolver(promotionFormSchema) },
    }),
  );
  const [attempts] = useState(() => new Map<string, string>());
  const published = items.filter((item) => item.status === 'published');
  const list = `${routes.business}/${businessId}/promotions`;

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        id="new-promotion"
        back={list}
        title="Nova promoção"
        info="Pausar, encerrar ou deixar vencer não devolve o crédito. A oferta é sua: sem cupom nem pagamento pela Bora Marca."
      />
      <p className="text-sm text-ink-secondary">Publicar usa 1 crédito.</p>
      {credits?.balance === 0 ? <NoCreditsNotice /> : null}
      {live >= PROMOTION_ACTIVE_LIMIT ? (
        <p>
          Você já tem {String(PROMOTION_ACTIVE_LIMIT)} promoções no ar. Encerre uma para publicar
          outra.
        </p>
      ) : credits?.balance === 0 ? null : (
        <Form
          store={store}
          aria-labelledby="new-promotion"
          submitLabel="Publicar promoção"
          pendingLabel="Publicando…"
          onSubmit={async (values) => {
            const body = toCreatePromotion(values);
            const content = JSON.stringify(body);
            const key = attempts.get(content) ?? crypto.randomUUID();
            attempts.set(content, key);
            try {
              await api.request(`/businesses/${businessId}/promotions`, promotionSchema, {
                method: 'POST',
                body,
                idempotencyKey: key,
              });
              toast.success('Promoção publicada');
              router.replace(list);
              router.refresh();
              return undefined;
            } catch (error) {
              return mapSubmitError(error, {
                fields: ['title', 'description', 'offerTerms', 'itemId', 'categorySlug'],
              });
            }
          }}
        >
          <DetailCard title="A oferta">
            <RadioGroupField
              name="kind"
              label="Sobre o quê"
              options={[
                { value: 'custom', label: 'Uma oferta livre' },
                { value: 'item', label: 'Um item meu' },
              ]}
            />
            <Target items={published} categories={categories} />
            <TextField name="title" label="Título" />
            <TextareaField
              name="description"
              label="Descrição"
              rows={4}
              maxLength={600}
              description="Sem link, e-mail, telefone nem cupom."
            />
            <TextField name="offerTerms" label="Condições" optional />
          </DetailCard>
          <DetailCard title="No ar">
            <SelectField
              name="durationDays"
              label="Quanto tempo no ar"
              options={[
                { value: '7', label: '7 dias' },
                { value: '15', label: '15 dias' },
                { value: '30', label: '30 dias' },
              ]}
            />
          </DetailCard>
        </Form>
      )}
    </div>
  );
}

function Target({
  items,
  categories,
}: {
  readonly items: readonly ManagedItem[];
  readonly categories: readonly ServiceCategory[];
}) {
  const kind: unknown = useBitField('kind').value;
  if (kind === 'item') {
    return items.length === 0 ? (
      <p>Você ainda não tem item publicado.</p>
    ) : (
      <SelectField
        name="itemId"
        label="Item"
        options={items.map((item) => ({ value: item.id, label: item.name }))}
      />
    );
  }
  return (
    <SelectField name="categorySlug" label="Categoria" options={categoryOptions(categories)} />
  );
}
