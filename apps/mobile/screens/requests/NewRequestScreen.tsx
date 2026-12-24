import {
  citySchema,
  neighborhoodSchema,
  PAGE_LIMIT_MAX,
  serviceCategorySchema,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';

import { CreditStatus } from '../../components/CreditStatus';
import {
  DateField,
  Form,
  formMasks,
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
import {
  initialOpenRequest,
  type OpenRequestFormValues,
  openRequestFormSchema,
  toOpenRequest,
  URGENCY,
} from './open-request-form';
import { useRouter } from '../../lib/router';

const all = `?limit=${String(PAGE_LIMIT_MAX)}`;

async function loadDirectory() {
  const [{ items: cities }, { items: categories }] = await Promise.all([
    api.requestPage(`/cities${all}`, citySchema),
    api.requestPage(`/categories${all}`, serviceCategorySchema),
  ]);
  const city = cities[0];
  if (!city) return null;
  const { items: neighborhoods } = await api.requestPage(
    `/cities/${city.slug}/neighborhoods${all}`,
    neighborhoodSchema,
  );
  return { city, categories, neighborhoods };
}

export function NewRequestScreen() {
  const { resource, reload } = useResource('open-request-directory', loadDirectory);
  return (
    <Screen>
      <ResourceView shape="form" resource={resource} loading="Carregando…" onRetry={reload}>
        {(directory) =>
          directory ? (
            <RequestForm {...directory} />
          ) : (
            <Notice tone="info" title="Ainda não há cidade ativa">
              O pedido de propostas abre quando a primeira cidade for ativada.
            </Notice>
          )
        }
      </ResourceView>
    </Screen>
  );
}

interface Option {
  readonly slug: string;
  readonly name: string;
}

function RequestForm({
  city,
  categories,
  neighborhoods,
}: {
  readonly city: Option;
  readonly categories: readonly Option[];
  readonly neighborhoods: readonly Option[];
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<OpenRequestFormValues>({
      initialValues: initialOpenRequest,
      fields: { preferredDate: { mask: formMasks.date } },
      validation: { resolver: zodResolver(openRequestFormSchema) },
    }),
  );
  // Uma chave por conteúdo: repetir o envio não cria dois pedidos nem gasta dois créditos.
  const [attempts] = useState(() => new Map<string, string>());
  const options = (items: readonly Option[]) =>
    items.map((item) => ({ value: item.slug, label: item.name }));

  return (
    <>
      <Heading
        title="Pedir propostas"
        lead={`Os profissionais de ${city.name} que atendem a categoria recebem o pedido. Antes de você escolher, eles veem só suas iniciais e o bairro. Quem tem plano Profissional Plus recebe 6 horas antes; isso não muda a ordem das propostas nem a sua escolha.`}
      />
      <CreditStatus spending />
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = toOpenRequest(city.slug, values);
          const content = JSON.stringify(body);
          const key = attempts.get(content) ?? Crypto.randomUUID();
          attempts.set(content, key);
          try {
            const created = await api.request('/open-service-requests', serviceRequestSchema, {
              method: 'POST',
              body,
              idempotencyKey: key,
            });
            router.replace({
              pathname: '/requests/[requestId]',
              params: { requestId: created.id },
            });
            return undefined;
          } catch (error) {
            return mapSubmitError(error, {
              fields: ['categorySlug', 'neighborhoodSlug', 'description', 'preferredDate'],
            });
          }
        }}
        successMessage="Pedido de propostas enviado"
        submitLabel="Pedir propostas"
        pendingLabel="Enviando…"
      >
        <SelectField name="categorySlug" label="Tipo de serviço" options={options(categories)} />
        <SelectField name="neighborhoodSlug" label="Seu bairro" options={options(neighborhoods)} />
        <TextareaField
          name="description"
          label="O que você precisa"
          maxLength={1000}
          description="Não inclua nome, telefone nem endereço aqui."
        />
        <RadioGroupField
          name="urgency"
          label="Quando"
          options={Object.entries(URGENCY).map(([value, label]) => ({ value, label }))}
        />
        <RadioGroupField
          name="context"
          label="Onde será o atendimento"
          options={[
            { value: 'general', label: 'A combinar' },
            { value: 'home_service', label: 'No meu endereço' },
          ]}
        />
        <AddressLine />
        <DateField name="preferredDate" label="Data de preferência" optional />
      </Form>
    </>
  );
}

function AddressLine() {
  const context: unknown = useBitField('context').value;
  return context === 'home_service' ? (
    <TextField
      name="addressLine"
      label="Rua e número"
      description="Só o profissional escolhido recebe, depois do aceite."
    />
  ) : null;
}
