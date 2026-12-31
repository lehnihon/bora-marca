'use client';

import {
  type ManagedBusiness,
  managedBusinessSchema,
  type ServiceCategory,
  updateBusinessRequestSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import { DetailCard } from '../../components/Detail';
import {
  CheckboxField,
  Form,
  formMasks,
  PhoneField,
  TextareaField,
  TextField,
} from '../../components/form';
import { fieldId } from '../../components/form/form-context';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import {
  businessFormFields,
  businessFormSchema,
  type BusinessFormValues,
  businessPathMap,
  toBusinessFormValues,
  toUpdateBusinessRequest,
} from './business-form';

/** Qual parte do cadastro a página edita; o envio leva o negócio inteiro. */
export function BusinessFormScreen({
  business,
  categories,
  part,
}: {
  readonly business: ManagedBusiness;
  readonly categories: readonly ServiceCategory[];
  readonly part: 'data' | 'services';
}) {
  const router = useRouter();
  const options = categoryOptions(categories);
  const slugs = options.map((option) => option.value);
  const version = useRef(business.version);
  const [store] = useState(() =>
    createBitStore<BusinessFormValues>({
      initialValues: toBusinessFormValues(business, slugs),
      fields: { phone: { mask: formMasks.phone } },
      validation: { resolver: zodResolver(businessFormSchema) },
    }),
  );
  async function submit(values: BusinessFormValues) {
    const body = updateBusinessRequestSchema.safeParse(
      toUpdateBusinessRequest(values, version.current),
    );
    if (!body.success) return { fieldErrors: {}, summary: ['Revise os campos indicados.'] };
    try {
      const updated = await api.request(`/businesses/${business.id}`, managedBusinessSchema, {
        method: 'PATCH',
        body: body.data,
      });
      version.current = updated.version;
      store.write.setValues(toBusinessFormValues(updated, slugs), { rebase: true });
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: businessFormFields, pathMap: businessPathMap });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        id="business-form-title"
        back={`${routes.business}/${business.id}`}
        title={part === 'data' ? 'Dados do negócio' : 'Serviços que você orça'}
        info={
          part === 'data'
            ? `Dados que aparecem na busca em ${business.cityName}.`
            : 'Seu negócio aparece na busca por estes serviços.'
        }
      />
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="business-form-title"
        successMessage="Dados salvos"
        submitLabel={part === 'data' ? 'Salvar dados' : 'Salvar serviços'}
        pendingLabel="Salvando…"
      >
        {part === 'data' ? (
          <DetailCard title="Dados do negócio">
            <TextField name="name" label="Nome do negócio" autoComplete="organization" />
            <TextareaField
              name="description"
              label="Descrição"
              optional
              maxLength={600}
              description="O que você faz e onde atende, em poucas linhas."
            />
            <PhoneField
              name="phone"
              label="Telefone comercial"
              optional
              description="Com DDD. É o número do botão WhatsApp no seu perfil."
            />
          </DetailCard>
        ) : (
          <DetailCard>
            <fieldset id={fieldId('categories')} tabIndex={-1} className="flex flex-col gap-1">
              <legend className="font-semibold text-ink">Escolha até 10</legend>
              {options.map((option) => (
                <CheckboxField
                  key={option.value}
                  name={`categories.${option.value}`}
                  label={option.label}
                />
              ))}
            </fieldset>
          </DetailCard>
        )}
      </Form>
    </div>
  );
}
