'use client';

import {
  type BusinessGallery,
  type BusinessLogo,
  type ManagedBusiness,
  managedBusinessSchema,
  type ServiceCategory,
  updateBusinessRequestSchema,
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
  TextareaField,
  TextField,
} from '../../components/form';
import { fieldId } from '../../components/form/form-context';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { BackLink } from './BackLink';
import { GalleryForm } from './GalleryForm';
import { LogoForm } from './LogoForm';
import {
  businessFormFields,
  businessFormSchema,
  type BusinessFormValues,
  businessPathMap,
  toBusinessFormValues,
  toUpdateBusinessRequest,
} from './business-form';

export function BusinessEditScreen({
  business,
  categories,
  logo,
  gallery,
}: {
  readonly business: ManagedBusiness;
  readonly categories: readonly ServiceCategory[];
  readonly logo: BusinessLogo;
  readonly gallery: BusinessGallery;
}) {
  const router = useRouter();
  const options = categoryOptions(categories);
  const slugs = options.map((option) => option.value);
  const version = useRef(business.version);
  const [saved, setSaved] = useState(false);
  const [store] = useState(() =>
    createBitStore<BusinessFormValues>({
      initialValues: toBusinessFormValues(business, slugs),
      fields: { phone: { mask: formMasks.phone } },
      validation: { resolver: zodResolver(businessFormSchema) },
    }),
  );

  async function submit(values: BusinessFormValues) {
    setSaved(false);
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
      setSaved(true);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: businessFormFields, pathMap: businessPathMap });
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <BackLink href={routes.business}>Voltar aos meus negócios</BackLink>
      <PageHeading
        id="business-title"
        title={business.name}
        lead={`Dados que aparecem na busca em ${business.cityName}.`}
      />
      {business.moderationStatus !== 'approved' ? (
        <Notice tone="warning" title="Este negócio não aparece na busca">
          O cadastro ainda não está aprovado.
        </Notice>
      ) : null}
      <BackLink href={`${routes.business}/${business.id}/requests`}>Pedidos de orçamento</BackLink>
      <BackLink href={`${routes.business}/${business.id}/opportunities`}>
        Oportunidades abertas
      </BackLink>
      <BackLink href={`${routes.business}/${business.id}/orders`}>Pedidos de produtos</BackLink>
      <BackLink href={`${routes.business}/${business.id}/location`}>Onde você atende</BackLink>
      <BackLink href={`${routes.business}/${business.id}/services`}>Serviços e preços</BackLink>
      <BackLink href={`${routes.business}/${business.id}/agenda`}>Agenda</BackLink>
      <BackLink href={`${routes.business}/${business.id}/products`}>Produtos</BackLink>
      <BackLink href={`${routes.business}/${business.id}/promotions`}>Promoções</BackLink>
      <BackLink href={`${routes.business}/${business.id}/staff`}>Equipe</BackLink>
      <BackLink href={`${routes.business}/${business.id}/hours`}>Horários e bloqueios</BackLink>
      <LogoForm businessId={business.id} businessName={business.name} initial={logo} />
      <GalleryForm businessId={business.id} businessName={business.name} initial={gallery} />
      {saved ? <Notice tone="success" role="status" title="Dados salvos" /> : null}
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="business-title"
        submitLabel="Salvar negócio"
        pendingLabel="Salvando…"
      >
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
          description="Com DDD. Ainda não aparece para os clientes."
        />
        <fieldset id={fieldId('categories')} tabIndex={-1} className="flex flex-col gap-1">
          <legend className="font-semibold text-ink">Serviços que você orça</legend>
          <p className="text-sm text-ink-secondary">
            Seu negócio aparece na busca por estes serviços.
          </p>
          {options.map((option) => (
            <CheckboxField
              key={option.value}
              name={`categories.${option.value}`}
              label={option.label}
            />
          ))}
        </fieldset>
      </Form>
    </div>
  );
}
