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

import { ButtonLink } from '../../components/ButtonLink';
import {
  CheckboxField,
  Form,
  formMasks,
  PhoneField,
  TextareaField,
  TextField,
} from '../../components/form';
import { fieldId } from '../../components/form/form-context';
import { LinkGroup } from '../../components/LinkGroup';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { categoryOptions } from '../../lib/category-options';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import { GalleryForm } from './GalleryForm';
import { LogoForm } from './LogoForm';
import { ToolsForm } from './ToolsForm';
import {
  businessFormFields,
  businessFormSchema,
  type BusinessFormValues,
  businessPathMap,
  toBusinessFormValues,
  toUpdateBusinessRequest,
} from './business-form';
import { DetailCard } from '../../components/Detail';

const LINKS = [
  {
    title: 'Cadastro',
    links: [
      ['Horários e folgas', 'hours'],
      ['Equipe', 'staff'],
      ['Onde você atende', 'location'],
    ],
  },
  {
    title: 'Divulgação e pedidos',
    links: [
      ['Promoções', 'promotions'],
      ['Pedidos de orçamento', 'requests'],
      ['Pedidos', 'orders'],
    ],
  },
] as const;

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
        id="business-title"
        title="Negócio"
        lead={business.name}
        bell
        info={`Dados que aparecem na busca em ${business.cityName}.`}
      />
      {business.moderationStatus !== 'approved' ? (
        <Notice tone="warning" title="Este negócio não aparece na busca">
          O cadastro ainda não está aprovado.
        </Notice>
      ) : null}
      <ToolsForm businessId={business.id} initial={business.tools} />
      <ButtonLink href={`/profiles/${business.slug}`} variant="secondary">
        Ver como o cliente vê
      </ButtonLink>
      {LINKS.map((group) => (
        <LinkGroup
          key={group.title}
          title={group.title}
          links={group.links.map(([label, area]) => [
            label,
            `${routes.business}/${business.id}/${area}`,
          ])}
        />
      ))}
      <LogoForm businessId={business.id} businessName={business.name} initial={logo} />
      <GalleryForm businessId={business.id} businessName={business.name} initial={gallery} />
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="business-title"
        successMessage="Dados salvos"
        submitLabel="Salvar negócio"
        pendingLabel="Salvando…"
      >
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
        <DetailCard>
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
        </DetailCard>
      </Form>
    </div>
  );
}
