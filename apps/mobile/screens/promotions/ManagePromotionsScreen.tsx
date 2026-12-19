import {
  managedProductSchema,
  managedServiceSchema,
  PAGE_LIMIT_MAX,
  PROMOTION_ACTIVE_LIMIT,
  type Promotion,
  promotionSchema,
  serviceCategorySchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { CreditStatus } from '../../components/CreditStatus';
import {
  Form,
  RadioGroupField,
  SelectField,
  TextareaField,
  TextField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import {
  EMPTY_PROMOTION,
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
const all = `?limit=${String(PAGE_LIMIT_MAX)}`;

async function load(businessId: string) {
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const [promotions, services, products, categories] = await Promise.all([
    api.request(`${base}/promotions`, z.array(promotionSchema)),
    api.requestPage(`${base}/services${all}`, managedServiceSchema),
    api.requestPage(`${base}/products${all}`, managedProductSchema),
    api.requestPage(`/categories${all}`, serviceCategorySchema),
  ]);
  return {
    promotions,
    services: services.items.filter((item) => item.status === 'published'),
    products: products.items.filter((item) => item.status === 'published'),
    categories: categories.items,
  };
}
type Data = Awaited<ReturnType<typeof load>>;

/** Gestão das promoções do negócio no app: publicar, pausar, retomar e encerrar; sem aprovação prévia nem push. */
export function ManagePromotionsScreen({ businessId }: { readonly businessId: string }) {
  const { resource, reload } = useResource(`promotions-${businessId}`, () => load(businessId));
  return (
    <Screen>
      <Heading title="Promoções" />
      <Text style={text.body}>
        Aparecem na página inicial, sem aprovação prévia e sem aviso por push. Até{' '}
        {String(PROMOTION_ACTIVE_LIMIT)} no ar por negócio.
      </Text>
      <ResourceView resource={resource} loading="Carregando as promoções…" onRetry={reload}>
        {(data) => <Manage businessId={businessId} data={data} reload={reload} />}
      </ResourceView>
    </Screen>
  );
}

function Manage({
  businessId,
  data,
  reload,
}: {
  readonly businessId: string;
  readonly data: Data;
  readonly reload: () => void;
}) {
  const [status, setStatus] = useState<string | null>(null);
  const [attempts] = useState(() => new Map<string, string>());
  const [store] = useState(() =>
    createBitStore<PromotionFormValues>({
      initialValues: EMPTY_PROMOTION,
      validation: { resolver: zodResolver(promotionFormSchema) },
    }),
  );
  const live = data.promotions.filter((item) => item.status === 'active').length;

  async function act(item: Promotion, action: 'pause' | 'resume' | 'end') {
    try {
      await api.request(
        `/businesses/${businessId}/promotions/${item.id}/transitions`,
        promotionSchema,
        { method: 'POST', body: { action } },
      );
      setStatus('Promoção atualizada.');
      reload();
    } catch (error) {
      setStatus(mapSubmitError(error, { fields: [] }).summary[0] ?? 'Não foi possível atualizar.');
    }
  }

  return (
    <View style={{ gap: theme.space[4] }}>
      {status ? <Notice tone="info" live="polite" title={status} /> : null}
      {data.promotions.length === 0 ? <Text style={text.body}>Nenhuma promoção ainda.</Text> : null}
      {data.promotions.map((item) => (
        <Card key={item.id}>
          <Text style={text.heading} accessibilityRole="header">
            {item.title}
          </Text>
          <Text style={text.small}>
            {STATUS[item.status]} · {item.categoryName} · até {day.format(new Date(item.endsAt))}
          </Text>
          {item.removalReason ? <Text style={text.small}>Motivo: {item.removalReason}</Text> : null}
          {item.status === 'active' ? (
            <Button
              label="Pausar"
              variant="secondary"
              hint={item.title}
              onPress={() => void act(item, 'pause')}
            />
          ) : null}
          {item.canResume ? (
            <Button
              label="Retomar"
              variant="secondary"
              hint={item.title}
              onPress={() => void act(item, 'resume')}
            />
          ) : null}
          {item.status === 'active' || item.canResume ? (
            <Button
              label="Encerrar"
              variant="danger"
              hint={item.title}
              onPress={() => void act(item, 'end')}
            />
          ) : null}
        </Card>
      ))}
      <Text style={text.heading} accessibilityRole="header">
        Publicar promoção
      </Text>
      <Text style={text.small}>
        Pausar, encerrar ou deixar vencer não devolve o crédito. A oferta é sua: sem cupom nem
        pagamento pela Bora Marca.
      </Text>
      <CreditStatus spending />
      {live >= PROMOTION_ACTIVE_LIMIT ? (
        <Text style={text.body}>
          Você já tem {String(PROMOTION_ACTIVE_LIMIT)} promoções no ar. Encerre uma para publicar
          outra.
        </Text>
      ) : (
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
              setStatus('Promoção publicada.');
              reload();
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
          <Target data={data} />
          <TextField name="title" label="Título" />
          <TextareaField
            name="description"
            label="A oferta"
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
    </View>
  );
}

function Target({ data }: { readonly data: Data }) {
  const kind: unknown = useBitField('kind').value;
  if (kind === 'service') {
    return data.services.length === 0 ? (
      <Text style={text.body}>Você ainda não tem serviço publicado.</Text>
    ) : (
      <SelectField
        name="serviceId"
        label="Serviço"
        options={data.services.map((item) => ({ value: item.id, label: item.name }))}
      />
    );
  }
  if (kind === 'product') {
    return data.products.length === 0 ? (
      <Text style={text.body}>Você ainda não tem produto publicado.</Text>
    ) : (
      <SelectField
        name="productId"
        label="Produto"
        options={data.products.map((item) => ({ value: item.id, label: item.name }))}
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
