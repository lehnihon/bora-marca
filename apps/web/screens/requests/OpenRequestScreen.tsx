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
import { PageHeading } from '../../components/PageHeading';
import { CreditStatus } from '../../components/CreditStatus';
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
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading
        title="Pedir propostas"
        lead={`Os profissionais de ${city.name} que atendem a categoria recebem o pedido. Antes de você escolher, eles veem só suas iniciais e o bairro. Quem tem plano Profissional Plus recebe 6 horas antes; isso não muda a ordem das propostas nem a sua escolha.`}
      />
      {credits ? <CreditStatus credits={credits} spending /> : null}
      {credits?.balance === 0 ? null : (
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
              router.push(`${routes.requests}/${created.id}`);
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
          <SelectField
            name="neighborhoodSlug"
            label="Seu bairro"
            options={options(neighborhoods)}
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
