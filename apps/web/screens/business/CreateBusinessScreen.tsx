'use client';

import {
  type BusinessSuggestions,
  businessSuggestionsSchema,
  managedBusinessSchema,
  type ServiceCategory,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';

import {
  CheckboxField,
  Form,
  formMasks,
  PhoneField,
  SelectField,
  TextField,
} from '../../components/form';
import { fieldId } from '../../components/form/form-context';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { saveDefaultBusiness } from '../../lib/default-business-action';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import {
  createBusinessFields,
  createBusinessFormSchema,
  type CreateBusinessFormValues,
  createBusinessPathMap,
  toCreateBusinessRequest,
} from './create-business-form';
import { Suggestions } from './Suggestions';
import { DetailCard } from '../../components/Detail';

/** Perfil do zero; só aparece para clientes depois de aprovado. */
export function CreateBusinessScreen({
  city,
  categories,
  neighborhoods,
}: {
  readonly city: { readonly slug: string; readonly name: string };
  readonly categories: readonly ServiceCategory[];
  readonly neighborhoods: readonly { readonly slug: string; readonly name: string }[];
}) {
  const router = useRouter();
  const options = categoryOptions(categories);
  const [similar, setSimilar] = useState<BusinessSuggestions['items']>([]);
  // Quem já viu os parecidos e insiste no mesmo nome quer mesmo um perfil novo.
  const checked = useRef<string | null>(null);
  const [store] = useState(() =>
    createBitStore<CreateBusinessFormValues>({
      initialValues: {
        name: '',
        neighborhood: '',
        phone: '',
        categories: Object.fromEntries(options.map((option) => [option.value, false])),
      },
      fields: { phone: { mask: formMasks.phone } },
      validation: { resolver: zodResolver(createBusinessFormSchema) },
    }),
  );

  async function submit(values: CreateBusinessFormValues) {
    const body = toCreateBusinessRequest(values, city.slug);
    try {
      if (body.name.length >= 3 && checked.current !== body.name) {
        const query = `name=${encodeURIComponent(body.name)}&citySlug=${city.slug}`;
        const found = await api.request(
          `/me/business-suggestions?${query}`,
          businessSuggestionsSchema,
        );
        checked.current = body.name;
        setSimilar(found.items);
        if (found.items.length > 0) return undefined;
      }
      const created = await api.request('/me/businesses', managedBusinessSchema, {
        method: 'POST',
        body,
      });
      await saveDefaultBusiness(created.id);
      // Segue para marcar o endereço no mapa.
      router.replace(`${routes.business}/${created.id}/location`);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, {
        fields: createBusinessFields,
        pathMap: createBusinessPathMap,
      });
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        back="/business"
        id="create-title"
        title="Criar meu perfil"
        lead={`Em ${city.name}. Ele aparece para clientes depois que a gente conferir.`}
      />
      {similar.length > 0 ? (
        <Suggestions
          title="Seu negócio já está na lista?"
          note="Se for um deles, abra e toque em “É o meu negócio”. Se não for, envie de novo."
          items={similar}
        />
      ) : null}
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="create-title"
        successMessage="Perfil enviado para aprovação"
        submitLabel="Enviar para aprovação"
        pendingLabel="Enviando…"
      >
        <DetailCard title="O negócio">
          <TextField name="name" label="Nome do negócio" autoComplete="organization" />
          <SelectField
            name="neighborhood"
            label="Bairro"
            options={neighborhoods.map((item) => ({ value: item.slug, label: item.name }))}
          />
          <PhoneField
            name="phone"
            label="Telefone comercial"
            description="Com DDD. É o número do botão WhatsApp no seu perfil."
          />
        </DetailCard>
        <DetailCard>
          <fieldset id={fieldId('categories')} tabIndex={-1} className="flex flex-col gap-1">
            <legend className="font-semibold text-ink">Serviços que você faz</legend>
            {options.map((option) => (
              <CheckboxField
                key={option.value}
                name={`categories.${option.value}`}
                label={option.label}
              />
            ))}
          </fieldset>
        </DetailCard>
      </Form>
    </div>
  );
}
