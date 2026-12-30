'use client';

import type { CreditBalance } from '@bora-marca/contracts';
import { type RequestOptions, serviceRequestSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { useBitField } from '@lehnihon/bit-form/react';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  DateField,
  Form,
  formMasks,
  RadioGroupField,
  SelectField,
  TextareaField,
  TextField,
} from '../../components/form';
import { DetailCard } from '../../components/Detail';
import { PageHeading } from '../../components/PageHeading';
import { NoCreditsNotice } from '../../components/CreditStatus';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { URGENCY } from './labels';
import {
  NO_SERVICE,
  requestFormSchema,
  type RequestFormValues,
  toCreateRequest,
} from './request-forms';

export function RequestFormScreen({
  options,
  credits,
}: {
  readonly options: RequestOptions;
  readonly credits: CreditBalance | null;
}) {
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
  // A mesma chave vale enquanto o conteúdo não muda: reenviar não cria dois pedidos.
  const [attempts] = useState(() => new Map<string, string>());

  if (options.categories.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeading back="/requests" title={`Orçamento com ${options.businessName}`} />
        <p>Este negócio não está recebendo pedidos de orçamento pela Bora Marca.</p>
      </div>
    );
  }

  async function submit(values: RequestFormValues) {
    const body = toCreateRequest(options.businessSlug, values);
    const content = JSON.stringify(body);
    const key = attempts.get(content) ?? crypto.randomUUID();
    attempts.set(content, key);
    try {
      const created = await api.request('/service-requests', serviceRequestSchema, {
        method: 'POST',
        body,
        idempotencyKey: key,
      });
      router.replace(`${routes.requests}/${created.id}?created=1`);
      return undefined;
    } catch (error) {
      return mapSubmitError(error, {
        fields: ['categorySlug', 'itemId', 'description', 'preferredDate'],
      });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        back="/requests"
        id="request-title"
        title={`Orçamento com ${options.businessName}`}
        info="O negócio vê o bairro agora. Rua, número e telefone só depois que você aceitar a proposta. Cada pedido usa 1 crédito, que não volta se ele for cancelado ou vencer."
      />
      {credits?.balance === 0 ? (
        <NoCreditsNotice />
      ) : (
        <Form
          store={store}
          onSubmit={submit}
          aria-labelledby="request-title"
          successMessage="Pedido enviado"
          submitLabel="Enviar pedido"
          pendingLabel="Enviando…"
        >
          <DetailCard title="O serviço">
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
          </DetailCard>
          <DetailCard title="Onde e quando">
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
          </DetailCard>
        </Form>
      )}
    </div>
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
      <TextField
        name="addressLine"
        label={ride ? 'Origem: rua e número' : 'Rua e número'}
        autoComplete="address-line1"
      />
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
