import {
  type RequestOptions,
  requestOptionsSchema,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import * as Crypto from 'expo-crypto';
import { useState } from 'react';

import { NoCreditsNotice } from '../../components/CreditStatus';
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
import { ApiRequestError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  NO_SERVICE,
  requestFormSchema,
  type RequestFormValues,
  toCreateRequest,
} from './direct-request-form';
import { URGENCY } from './open-request-form';
import { useRouter } from '../../lib/router';
import { BackButton } from '../../components/BackBar';
import { FormCard } from '../../components/FormCard';

/** `null`: quem administra o negócio não pede orçamento a si mesmo (409 da API). */
async function loadOptions(slug: string) {
  try {
    return await api.request(
      `/profiles/${encodeURIComponent(slug)}/request-options`,
      requestOptionsSchema,
    );
  } catch (error) {
    if (error instanceof ApiRequestError && error.code === 'conflict') return null;
    throw error;
  }
}

export function DirectRequestScreen({ slug }: { readonly slug: string }) {
  const { resource, reload } = useResource(`request-options:${slug}`, () => loadOptions(slug));
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView shape="form" resource={resource} loading="Carregando…" onRetry={reload}>
        {(options) => {
          if (!options) {
            return (
              <>
                <BackButton />
                <Notice tone="info" title="Este é o seu negócio">
                  Você não pode pedir orçamento a um negócio que administra.
                </Notice>
              </>
            );
          }
          if (options.categories.length === 0) {
            return (
              <>
                <BackButton />
                <Notice tone="info" title={options.businessName}>
                  Este negócio não está recebendo pedidos de orçamento pela Bora Marca.
                </Notice>
              </>
            );
          }
          return <DirectForm options={options} />;
        }}
      </ResourceView>
    </Screen>
  );
}

function DirectForm({ options }: { readonly options: RequestOptions }) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<RequestFormValues>({
      initialValues: {
        categorySlug: options.categories[0]?.slug ?? '',
        itemId: NO_SERVICE,
        description: '',
        urgency: 'standard',
        context: 'home_service',
        addressLine: '',
        district: '',
        destinationLine: '',
        destinationDistrict: '',
        preferredDate: '',
      },
      fields: { preferredDate: { mask: formMasks.date } },
      validation: { resolver: zodResolver(requestFormSchema) },
    }),
  );
  // Uma chave por conteúdo: repetir o envio não cria dois pedidos nem gasta dois créditos.
  const [attempts] = useState(() => new Map<string, string>());

  return (
    <>
      <Heading
        back
        title={`Orçamento com ${options.businessName}`}
        info="O negócio vê o bairro agora. Rua, número e telefone só depois que você aceitar a proposta. Cada pedido usa 1 crédito, que não volta se ele for cancelado ou vencer."
      />
      <NoCreditsNotice />
      <Form
        store={store}
        onSubmit={async (values) => {
          const body = toCreateRequest(options.businessSlug, values);
          const content = JSON.stringify(body);
          const key = attempts.get(content) ?? Crypto.randomUUID();
          attempts.set(content, key);
          try {
            const created = await api.request('/service-requests', serviceRequestSchema, {
              method: 'POST',
              body,
              idempotencyKey: key,
            });
            router.finishTo('/requests', {
              pathname: '/requests/[requestId]',
              params: { requestId: created.id },
            });
            return undefined;
          } catch (error) {
            return mapSubmitError(error, {
              fields: ['categorySlug', 'itemId', 'description', 'preferredDate'],
            });
          }
        }}
        successMessage="Pedido enviado"
        submitLabel="Enviar pedido"
        pendingLabel="Enviando…"
      >
        <FormCard title="O serviço">
          <SelectField
            name="categorySlug"
            label="Tipo de serviço"
            options={options.categories.map((item) => ({ value: item.slug, label: item.name }))}
          />
          <Services options={options} />
          <TextareaField
            name="description"
            label="O que você precisa"
            maxLength={1000}
            description="Não informe telefone, endereço completo nem dados de saúde."
          />
          <RadioGroupField
            name="urgency"
            label="Urgência"
            options={Object.entries(URGENCY).map(([value, label]) => ({ value, label }))}
          />
        </FormCard>
        <FormCard title="Onde e quando">
          <RadioGroupField
            name="context"
            label="Onde será"
            options={[
              { value: 'home_service', label: 'No meu endereço' },
              { value: 'general', label: 'No local do negócio ou a distância' },
              { value: 'ride_like', label: 'Um deslocamento entre dois endereços' },
            ]}
          />
          <Addresses />
          <DateField name="preferredDate" label="Data de preferência" optional />
        </FormCard>
      </Form>
    </>
  );
}

function Services({ options }: { readonly options: RequestOptions }) {
  const category: unknown = useBitField('categorySlug').value;
  const items = options.items.filter((item) => item.categorySlug === category);
  if (items.length === 0) return null;
  return (
    <SelectField
      name="itemId"
      label="Serviço"
      optional
      options={[
        { value: NO_SERVICE, label: 'Outro, descrito abaixo' },
        ...items.map((item) => ({ value: item.id, label: item.name })),
      ]}
    />
  );
}

function Addresses() {
  const context: unknown = useBitField('context').value;
  if (context === 'general') return null;
  const ride = context === 'ride_like';
  return (
    <>
      <TextField name="addressLine" label={ride ? 'Origem: rua e número' : 'Rua e número'} />
      <TextField name="district" label={ride ? 'Bairro de origem' : 'Bairro'} />
      {ride ? (
        <>
          <TextField name="destinationLine" label="Destino: rua e número" />
          <TextField name="destinationDistrict" label="Bairro de destino" />
        </>
      ) : null}
    </>
  );
}
