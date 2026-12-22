'use client';

import {
  type CreditBalance,
  type ManagedProduct,
  type ManagedService,
  PROMOTION_ACTIVE_LIMIT,
  type Promotion,
  promotionSchema,
  type ServiceCategory,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { CreditStatus } from '../../components/CreditStatus';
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
import { BackLink } from '../business/BackLink';
import {
  promotionFormSchema,
  type PromotionFormValues,
  toCreatePromotion,
} from './promotion-forms';

const STATUS: Record<Promotion['status'], string> = {
  active: 'No ar',
  paused: 'Pausada',
  ended: 'Encerrada',
  expired: 'Expirada',
  removed: 'Removida pela moderação',
};
const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });

export function PromotionsScreen({
  businessId,
  promotions,
  services,
  products,
  categories,
  credits,
}: {
  readonly businessId: string;
  readonly promotions: readonly Promotion[];
  readonly services: readonly ManagedService[];
  readonly products: readonly ManagedProduct[];
  readonly categories: readonly ServiceCategory[];
  readonly credits: CreditBalance | null;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<PromotionFormValues>({
      initialValues: {
        kind: 'custom',
        serviceId: '',
        productId: '',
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
  const [status, setStatus] = useState<string | null>(null);
  const live = promotions.filter((item) => item.status === 'active').length;
  const published = {
    services: services.filter((item) => item.status === 'published'),
    products: products.filter((item) => item.status === 'published'),
  };
  const base = `${routes.business}/${businessId}`;

  async function act(item: Promotion, action: 'pause' | 'resume' | 'end') {
    try {
      await api.request(
        `/businesses/${businessId}/promotions/${item.id}/transitions`,
        promotionSchema,
        {
          method: 'POST',
          body: { action },
        },
      );
      setStatus('Promoção atualizada.');
      router.refresh();
    } catch (error) {
      setStatus(mapSubmitError(error, { fields: [] }).summary[0] ?? 'Não foi possível atualizar.');
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={base}>Voltar ao negócio</BackLink>
      <PageHeading
        title="Promoções"
        lead={`Aparecem na página inicial, sem aprovação prévia e sem aviso por push. Até ${String(PROMOTION_ACTIVE_LIMIT)} no ar por negócio.`}
      />
      <div role="status" aria-live="polite">
        {status ? <p className="font-semibold">{status}</p> : null}
      </div>
      {promotions.length === 0 ? <p>Nenhuma promoção ainda.</p> : null}
      <ul className="divide-y divide-border-subtle border-y border-border-subtle">
        {promotions.map((item) => (
          <li key={item.id} className="flex flex-col gap-2 py-3">
            <p className="font-semibold break-words text-ink">{item.title}</p>
            <p className="text-ink-secondary">
              {STATUS[item.status]} · {item.categoryName} · até {day.format(new Date(item.endsAt))}
            </p>
            {item.removalReason ? (
              <p className="break-words">Motivo: {item.removalReason}</p>
            ) : null}
            <div className="flex flex-wrap gap-4">
              {item.status === 'active' ? (
                <button
                  type="button"
                  className="min-h-11 font-semibold"
                  onClick={() => void act(item, 'pause')}
                >
                  Pausar
                </button>
              ) : null}
              {item.canResume ? (
                <button
                  type="button"
                  className="min-h-11 font-semibold"
                  onClick={() => void act(item, 'resume')}
                >
                  Retomar
                </button>
              ) : null}
              {item.status === 'active' || item.canResume ? (
                <button
                  type="button"
                  className="min-h-11 font-semibold"
                  onClick={() => void act(item, 'end')}
                >
                  Encerrar
                </button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      <h2 id="new-promotion" className="font-brand text-xl font-semibold text-ink">
        Publicar promoção
      </h2>
      <p className="text-ink-secondary">
        Pausar, encerrar ou deixar vencer não devolve o crédito. A oferta é sua: sem cupom nem
        pagamento pela Bora Marca.
      </p>
      {credits ? <CreditStatus credits={credits} spending /> : null}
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
              setStatus('Promoção publicada.');
              router.refresh();
              return undefined;
            } catch (error) {
              return mapSubmitError(error, {
                fields: [
                  'title',
                  'description',
                  'offerTerms',
                  'serviceId',
                  'productId',
                  'categorySlug',
                ],
              });
            }
          }}
        >
          <RadioGroupField
            name="kind"
            label="Sobre o quê"
            options={[
              { value: 'custom', label: 'Uma oferta livre' },
              { value: 'service', label: 'Um serviço meu' },
              { value: 'product', label: 'Um produto meu' },
            ]}
          />
          <Target
            services={published.services}
            products={published.products}
            categories={categories}
          />
          <TextField name="title" label="Título" />
          <TextareaField
            name="description"
            label="A oferta"
            rows={4}
            maxLength={600}
            description="Sem link, e-mail, telefone nem cupom."
          />
          <TextField name="offerTerms" label="Condições" optional />
          <SelectField
            name="durationDays"
            label="Quanto tempo no ar"
            options={[
              { value: '7', label: '7 dias' },
              { value: '15', label: '15 dias' },
              { value: '30', label: '30 dias' },
            ]}
          />
        </Form>
      )}
    </div>
  );
}

function Target({
  services,
  products,
  categories,
}: {
  readonly services: readonly ManagedService[];
  readonly products: readonly ManagedProduct[];
  readonly categories: readonly ServiceCategory[];
}) {
  const kind: unknown = useBitField('kind').value;
  if (kind === 'service') {
    return services.length === 0 ? (
      <p>Você ainda não tem serviço publicado.</p>
    ) : (
      <SelectField
        name="serviceId"
        label="Serviço"
        options={services.map((item) => ({ value: item.id, label: item.name }))}
      />
    );
  }
  if (kind === 'product') {
    return products.length === 0 ? (
      <p>Você ainda não tem produto publicado.</p>
    ) : (
      <SelectField
        name="productId"
        label="Produto"
        options={products.map((item) => ({ value: item.id, label: item.name }))}
      />
    );
  }
  return (
    <SelectField name="categorySlug" label="Categoria" options={categoryOptions(categories)} />
  );
}
