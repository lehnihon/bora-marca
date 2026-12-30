'use client';

import type { CreditBalance } from '@bora-marca/contracts';
import { serviceRequestSchema } from '@bora-marca/contracts';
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
import { type OpenRequestFormValues, openRequestFormSchema, toOpenRequest } from './request-forms';

interface Option {
  readonly slug: string;
  readonly name: string;
}

export function OpenRequestScreen({
  city,
  categories,
  neighborhoods,
  credits,
}: {
  readonly city: Option;
  readonly categories: readonly Option[];
  readonly neighborhoods: readonly Option[];
  readonly credits: CreditBalance | null;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<OpenRequestFormValues>({
      initialValues: {
        categorySlug: '',
        neighborhoodSlug: '',
        description: '',
        urgency: 'standard',
        context: 'general',
        addressLine: '',
        preferredDate: '',
      },
      fields: { preferredDate: { mask: formMasks.date } },
      validation: { resolver: zodResolver(openRequestFormSchema) },
    }),
  );
  const [attempts] = useState(() => new Map<string, string>());
  const options = (items: readonly Option[]) =>
    items.map((item) => ({ value: item.slug, label: item.name }));

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        back="/requests"
        title="Pedir propostas"
        info={`Os profissionais de ${city.name} que atendem a categoria recebem o pedido. Antes de você escolher, eles veem só suas iniciais e o bairro. Quem tem plano Profissional Plus recebe 6 horas antes; isso não muda a ordem das propostas nem a sua escolha. Cada pedido usa 1 crédito, que não volta se ele for cancelado ou vencer.`}
      />
      {credits?.balance === 0 ? (
        <NoCreditsNotice />
      ) : (
        <Form
          store={store}
          onSubmit={async (values) => {
            const body = toOpenRequest(city.slug, values);
            const content = JSON.stringify(body);
            const key = attempts.get(content) ?? crypto.randomUUID();
            attempts.set(content, key);
            try {
              const created = await api.request('/open-service-requests', serviceRequestSchema, {
                method: 'POST',
                body,
                idempotencyKey: key,
              });
              router.replace(`${routes.requests}/${created.id}?created=1`);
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
          <DetailCard title="O serviço">
            <SelectField
              name="categorySlug"
              label="Tipo de serviço"
              options={options(categories)}
            />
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
          </DetailCard>
          <DetailCard title="Onde e quando">
            <SelectField
              name="neighborhoodSlug"
              label="Seu bairro"
              options={options(neighborhoods)}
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
          </DetailCard>
        </Form>
      )}
    </div>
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
