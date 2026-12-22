'use client';

import {
  adminCategorySchema,
  adminCitySchema,
  type AdminCategory,
  type AdminDirectory,
  type CategoryKind,
  updateDirectoryEntrySchema,
  type UpdateDirectoryEntry,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, SelectField, SwitchField, TextField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  categoryFormSchema,
  type CategoryFormValues,
  cityFormSchema,
  type CityFormValues,
  toCategory,
} from './directory-forms';

const KINDS: Record<CategoryKind, string> = {
  business: 'Negócio',
  service: 'Serviço',
  product: 'Produto',
};

export function DirectoryScreen({ initial }: { readonly initial: AdminDirectory }) {
  const [cities, setCities] = useState(initial.cities);
  const [categories, setCategories] = useState(initial.categories);
  const [status, setStatus] = useState<string | null>(null);

  return (
    <div className="flex max-w-3xl flex-col gap-8">
      <PageHeading
        title="Cidades e categorias"
        lead="Nada é apagado: desativar tira de novas buscas e escolhas. O endereço (slug) não muda depois de criado."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      <section className="flex flex-col gap-4" aria-labelledby="cities-title">
        <h2 id="cities-title" className="text-lg font-semibold">
          Cidades
        </h2>
        <ul className="divide-y divide-border-subtle">
          {cities.map((city) => (
            <Entry
              key={city.id}
              title={`${city.name} · ${city.stateCode}`}
              detail={city.slug}
              entry={city}
              onSave={async (body) => {
                const saved = await api.request(`/admin/cities/${city.id}`, adminCitySchema, {
                  method: 'PATCH',
                  body,
                });
                setCities((all) => all.map((item) => (item.id === saved.id ? saved : item)));
                setStatus(`${saved.name} salva.`);
              }}
            />
          ))}
        </ul>
        <NewCity
          key={cities.length}
          onCreated={(city) => {
            setCities((all) => [...all, city]);
            setStatus(`${city.name} cadastrada, ainda inativa.`);
          }}
        />
      </section>
      <section className="flex flex-col gap-4" aria-labelledby="categories-title">
        <h2 id="categories-title" className="text-lg font-semibold">
          Categorias
        </h2>
        <ul className="divide-y divide-border-subtle">
          {categories.map((category) => (
            <Entry
              key={category.id}
              title={category.name}
              detail={`${KINDS[category.kind]} · ${category.slug}${
                category.parentId ? ' · subcategoria' : ''
              }`}
              entry={category}
              onSave={async (body) => {
                const saved = await api.request(
                  `/admin/categories/${category.id}`,
                  adminCategorySchema,
                  { method: 'PATCH', body },
                );
                setCategories((all) => all.map((item) => (item.id === saved.id ? saved : item)));
                setStatus(`${saved.name} salva.`);
              }}
            />
          ))}
        </ul>
        <NewCategory
          key={categories.length}
          categories={categories}
          onCreated={(category) => {
            setCategories((all) => [...all, category]);
            setStatus(`${category.name} cadastrada.`);
          }}
        />
      </section>
    </div>
  );
}

function Entry({
  title,
  detail,
  entry,
  onSave,
}: {
  readonly title: string;
  readonly detail: string;
  readonly entry: UpdateDirectoryEntry;
  readonly onSave: (body: UpdateDirectoryEntry) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="flex flex-col gap-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words">
            {title}
            {entry.active ? '' : ' · inativa'}
          </p>
          <p className="break-words text-sm text-ink-secondary">{detail}</p>
        </div>
        <button
          type="button"
          className="min-h-11 text-brand-primary underline"
          aria-expanded={editing}
          onClick={() => {
            setEditing((open) => !open);
          }}
        >
          {editing ? 'Fechar' : 'Editar'}
          <span className="sr-only"> {title}</span>
        </button>
      </div>
      {editing ? (
        <EditEntry
          entry={entry}
          onSave={async (body) => {
            await onSave(body);
            setEditing(false);
          }}
        />
      ) : null}
    </li>
  );
}

function EditEntry({
  entry,
  onSave,
}: {
  readonly entry: UpdateDirectoryEntry;
  readonly onSave: (body: UpdateDirectoryEntry) => Promise<void>;
}) {
  const [store] = useState(() =>
    createBitStore<UpdateDirectoryEntry>({
      initialValues: { name: entry.name, active: entry.active },
      validation: { resolver: zodResolver(updateDirectoryEntrySchema) },
    }),
  );
  return (
    <Form
      store={store}
      aria-label={`Editar ${entry.name}`}
      submitLabel="Salvar"
      pendingLabel="Salvando…"
      onSubmit={async (values) => {
        try {
          await onSave(updateDirectoryEntrySchema.parse(values));
          return undefined;
        } catch (failure) {
          return mapSubmitError(failure, { fields: ['name', 'active'] });
        }
      }}
    >
      <TextField name="name" label="Nome" />
      <SwitchField name="active" label="Ativa" />
    </Form>
  );
}

function NewCity({
  onCreated,
}: {
  readonly onCreated: (city: AdminDirectory['cities'][number]) => void;
}) {
  const [store] = useState(() =>
    createBitStore<CityFormValues>({
      initialValues: { name: '', slug: '', stateCode: 'SP' },
      validation: { resolver: zodResolver(cityFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      aria-label="Nova cidade"
      submitLabel="Cadastrar cidade"
      pendingLabel="Cadastrando…"
      onSubmit={async (values) => {
        try {
          const created = await api.request('/admin/cities', adminCitySchema, {
            method: 'POST',
            body: cityFormSchema.parse(values),
          });
          onCreated(created);
          return undefined;
        } catch (failure) {
          return mapSubmitError(failure, { fields: ['name', 'slug', 'stateCode'] });
        }
      }}
    >
      <TextField name="name" label="Nome da cidade" />
      <TextField name="slug" label="Endereço (slug)" />
      <TextField name="stateCode" label="UF" />
    </Form>
  );
}

function NewCategory({
  categories,
  onCreated,
}: {
  readonly categories: readonly AdminCategory[];
  readonly onCreated: (category: AdminCategory) => void;
}) {
  const [store] = useState(() =>
    createBitStore<CategoryFormValues>({
      initialValues: { kind: '', name: '', slug: '', parentId: '' },
      validation: { resolver: zodResolver(categoryFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      aria-label="Nova categoria"
      submitLabel="Cadastrar categoria"
      pendingLabel="Cadastrando…"
      onSubmit={async (values) => {
        try {
          const created = await api.request('/admin/categories', adminCategorySchema, {
            method: 'POST',
            body: toCategory(values),
          });
          onCreated(created);
          return undefined;
        } catch (failure) {
          return mapSubmitError(failure, { fields: ['kind', 'name', 'slug', 'parentId'] });
        }
      }}
    >
      <SelectField
        name="kind"
        label="Tipo"
        options={Object.entries(KINDS).map(([value, label]) => ({ value, label }))}
      />
      <TextField name="name" label="Nome da categoria" />
      <TextField name="slug" label="Endereço (slug)" />
      <SelectField
        name="parentId"
        label="Categoria principal"
        optional
        placeholder="Nenhuma"
        options={categories
          .filter((category) => !category.parentId)
          .map((category) => ({
            value: category.id,
            label: `${category.name} (${KINDS[category.kind]})`,
          }))}
      />
    </Form>
  );
}
