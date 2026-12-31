import {
  managedItemSchema,
  PAGE_LIMIT_MAX,
  PROMOTION_ACTIVE_LIMIT,
  promotionSchema,
  serviceCategorySchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { NoCreditsNotice } from '../../components/CreditStatus';
import {
  Form,
  RadioGroupField,
  SelectField,
  TextareaField,
  TextField,
} from '../../components/form';
import { FormCard } from '../../components/FormCard';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { useRouter } from '../../lib/router';
import { text, theme } from '../../lib/theme';
import { toast } from '../../lib/toast';
import {
  EMPTY_PROMOTION,
  promotionFormSchema,
  type PromotionFormValues,
  toCreatePromotion,
} from './promotion-forms';

const all = `?limit=${String(PAGE_LIMIT_MAX)}`;

async function load(businessId: string) {
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const [promotions, items, categories] = await Promise.all([
    api.request(`${base}/promotions`, z.array(promotionSchema)),
    api.requestPage(`${base}/items${all}`, managedItemSchema),
    api.requestPage(`/categories${all}`, serviceCategorySchema),
  ]);
  return {
    live: promotions.filter((item) => item.status === 'active').length,
    items: items.items.filter((item) => item.status === 'published'),
    categories: categories.items,
  };
}
type Data = Awaited<ReturnType<typeof load>>;

/** Publicação de uma promoção; ao publicar, volta para a lista. */
export function PromotionFormScreen({ businessId }: { readonly businessId: string }) {
  const { resource, reload } = useResource(`promotion-new-${businessId}`, () => load(businessId));
  return (
    <Screen>
      <Heading
        back
        title="Nova promoção"
        info="Pausar, encerrar ou deixar vencer não devolve o crédito. A oferta é sua: sem cupom nem pagamento pela Bora Marca."
      />
      <ResourceView shape="cards" resource={resource} loading="Carregando…" onRetry={reload}>
        {(data) => <Publish businessId={businessId} data={data} />}
      </ResourceView>
    </Screen>
  );
}

function Publish({ businessId, data }: { readonly businessId: string; readonly data: Data }) {
  const router = useRouter();
  const [attempts] = useState(() => new Map<string, string>());
  const [store] = useState(() =>
    createBitStore<PromotionFormValues>({
      initialValues: EMPTY_PROMOTION,
      validation: { resolver: zodResolver(promotionFormSchema) },
    }),
  );
  if (data.live >= PROMOTION_ACTIVE_LIMIT) {
    return (
      <Text style={text.body}>
        Você já tem {String(PROMOTION_ACTIVE_LIMIT)} promoções no ar. Encerre uma para publicar
        outra.
      </Text>
    );
  }
  return (
    <View style={{ gap: theme.space[4] }}>
      <Text style={text.small}>Publicar usa 1 crédito.</Text>
      <NoCreditsNotice />
      <Form
        store={store}
        submitLabel="Publicar promoção"
        pendingLabel="Publicando…"
        onSubmit={async (values) => {
          const body = toCreatePromotion(values);
          const content = JSON.stringify(body);
          const key = attempts.get(content) ?? `${String(Date.now())}-${String(attempts.size)}`;
          attempts.set(content, key);
          try {
            await api.request(`/businesses/${businessId}/promotions`, promotionSchema, {
              method: 'POST',
              body,
              idempotencyKey: key,
            });
            toast.success('Promoção publicada');
            router.back();
            return undefined;
          } catch (error) {
            return mapSubmitError(error, {
              fields: ['title', 'description', 'offerTerms', 'itemId', 'categorySlug'],
            });
          }
        }}
      >
        <FormCard title="A oferta">
          <RadioGroupField
            name="kind"
            label="Sobre o quê"
            options={[
              { value: 'custom', label: 'Uma oferta livre' },
              { value: 'item', label: 'Um item meu' },
            ]}
          />
          <Target data={data} />
          <TextField name="title" label="Título" />
          <TextareaField
            name="description"
            label="Descrição"
            maxLength={600}
            description="Sem link, e-mail, telefone nem cupom."
          />
          <TextField name="offerTerms" label="Condições" optional />
        </FormCard>
        <FormCard title="No ar">
          <SelectField
            name="durationDays"
            label="Quanto tempo no ar"
            options={[
              { value: '7', label: '7 dias' },
              { value: '15', label: '15 dias' },
              { value: '30', label: '30 dias' },
            ]}
          />
        </FormCard>
      </Form>
    </View>
  );
}

function Target({ data }: { readonly data: Data }) {
  const kind: unknown = useBitField('kind').value;
  if (kind === 'item') {
    return data.items.length === 0 ? (
      <Text style={text.body}>Você ainda não tem item publicado.</Text>
    ) : (
      <SelectField
        name="itemId"
        label="Item"
        options={data.items.map((item) => ({ value: item.id, label: item.name }))}
      />
    );
  }
  return (
    <SelectField
      name="categorySlug"
      label="Categoria"
      options={data.categories.map((item) => ({ value: item.slug, label: item.name }))}
    />
  );
}
