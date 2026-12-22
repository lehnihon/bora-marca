import {
  type BusinessSummary,
  businessSummarySchema,
  type City,
  citySchema,
  type Neighborhood,
  neighborhoodSchema,
  PAGE_LIMIT_MAX,
  type ServiceCategory,
  serviceCategorySchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { ComboboxField, Form, SelectField, TextField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { neighborhoodFilterEnabled } from '../../lib/features';
import { text, theme } from '../../lib/theme';
import { BusinessList } from './BusinessList';
import { UseMyLocation } from './UseMyLocation';
import {
  ANY,
  categoryOptions,
  initialSearch,
  OFFER_OPTIONS,
  PRICE_OPTIONS,
  searchFormSchema,
  type SearchFormValues,
  searchQuery,
} from './search-form';

const all = `?limit=${String(PAGE_LIMIT_MAX)}`;

async function loadDirectory() {
  const [{ items: cities }, { items: categories }] = await Promise.all([
    api.requestPage(`/cities${all}`, citySchema),
    api.requestPage(`/categories${all}`, serviceCategorySchema),
  ]);
  return { cities, categories };
}

export function SearchScreen() {
  const { resource, reload } = useResource('directory', loadDirectory);
  return (
    <Screen>
      <Heading title="Buscar profissionais" />
      <ResourceView resource={resource} loading="Carregando a busca…" onRetry={reload}>
        {({ cities, categories }) =>
          cities[0] ? (
            <CitySearch cities={cities} initialCity={cities[0]} categories={categories} />
          ) : (
            <Notice tone="info" title="Ainda não há cidade ativa">
              A busca abre quando a primeira cidade for ativada.
            </Notice>
          )
        }
      </ResourceView>
    </Screen>
  );
}

function CitySearch({
  cities,
  initialCity,
  categories,
}: {
  readonly cities: readonly City[];
  readonly initialCity: City;
  readonly categories: readonly ServiceCategory[];
}) {
  const [city, setCity] = useState(initialCity);
  return (
    <View style={{ gap: theme.space[5] }}>
      {cities.length > 1 ? (
        <View style={{ gap: theme.space[2] }}>
          <Text style={text.label}>Cidade: {city.name}</Text>
          {cities
            .filter((item) => item.id !== city.id)
            .map((item) => (
              <Button
                key={item.id}
                variant="text"
                compact
                icon="location-outline"
                label={`Buscar em ${item.name}`}
                onPress={() => {
                  setCity(item);
                }}
              />
            ))}
        </View>
      ) : null}
      {/* Trocar de cidade recomeça os filtros: bairro e resultados são dela. */}
      <CityResults key={city.id} city={city} categories={categories} />
    </View>
  );
}

function CityResults({
  city,
  categories,
}: {
  readonly city: City;
  readonly categories: readonly ServiceCategory[];
}) {
  const neighborhoods = useResource(city.slug, async () => {
    if (!neighborhoodFilterEnabled) return [];
    const page = await api.requestPage(
      `/cities/${city.slug}/neighborhoods${all}`,
      neighborhoodSchema,
    );
    return page.items;
  });
  const [filters, setFilters] = useState<SearchFormValues>(() => initialSearch(city.slug));
  const [showFilters, setShowFilters] = useState(false);
  const [store] = useState(() =>
    createBitStore<SearchFormValues>({
      initialValues: initialSearch(city.slug),
      validation: { resolver: zodResolver(searchFormSchema) },
    }),
  );

  return (
    <ResourceView
      resource={neighborhoods.resource}
      loading="Carregando a busca…"
      onRetry={neighborhoods.reload}
    >
      {(items: Neighborhood[]) => (
        <View style={{ gap: theme.space[6] }}>
          <Form
            store={store}
            onSubmit={(values) => {
              setFilters({ ...values });
              setShowFilters(false);
              return Promise.resolve(undefined);
            }}
            submitLabel="Buscar"
            pendingLabel="Buscando…"
          >
            <TextField name="q" label="Nome, serviço ou produto" optional />
            <Button
              label={showFilters ? 'Esconder filtros' : 'Filtros'}
              icon="options-outline"
              variant="text"
              compact
              onPress={() => {
                setShowFilters(!showFilters);
              }}
            />
            {showFilters ? (
              <>
                {neighborhoodFilterEnabled ? (
                  <UseMyLocation
                    city={city.slug}
                    onFound={(slug) => {
                      store.write.setField('neighborhood', slug);
                    }}
                  />
                ) : null}
                <SelectField
                  name="category"
                  label="Serviço"
                  optional
                  options={[
                    { value: ANY, label: 'Todos os serviços' },
                    ...categoryOptions(categories),
                  ]}
                />
                {neighborhoodFilterEnabled ? (
                  <ComboboxField
                    name="neighborhood"
                    label="Seu bairro"
                    optional
                    description="Mostra quem atende aí e coloca os mais próximos na frente."
                    options={[
                      { value: ANY, label: 'Qualquer bairro' },
                      ...[...items]
                        .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
                        .map((item) => ({ value: item.slug, label: item.name })),
                    ]}
                  />
                ) : null}
                <SelectField name="offer" label="Tipo" optional options={OFFER_OPTIONS} />
                <SelectField name="price" label="Preço" optional options={PRICE_OPTIONS} />
              </>
            ) : null}
          </Form>
          <Results key={searchQuery(filters)} citySlug={city.slug} filters={filters} />
        </View>
      )}
    </ResourceView>
  );
}

function Results({
  citySlug,
  filters,
}: {
  readonly citySlug: string;
  readonly filters: SearchFormValues;
}) {
  const fetchPage = (cursor?: string) =>
    api.requestPage(
      `/cities/${citySlug}/businesses?${searchQuery(filters, cursor)}`,
      businessSummarySchema,
    );
  const first = useResource(searchQuery(filters), () => fetchPage());
  const [more, setMore] = useState<{
    readonly items: BusinessSummary[];
    readonly cursor: string | null;
  } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  async function loadMore(cursor: string) {
    setFailure(null);
    try {
      const page = await fetchPage(cursor);
      setMore((current) => ({
        items: [...(current?.items ?? []), ...page.items],
        cursor: page.page.nextCursor,
      }));
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        Quem atende
      </Text>
      <ResourceView resource={first.resource} loading="Buscando…" onRetry={first.reload}>
        {(data) => {
          const cursor = more ? more.cursor : data.page.nextCursor;
          const items = [...data.items, ...(more?.items ?? [])];
          return items.length === 0 ? (
            <Notice tone="info" title="Ninguém encontrado com esses filtros">
              Mude um filtro ou o termo da busca.
            </Notice>
          ) : (
            <View style={{ gap: theme.space[3] }}>
              <BusinessList items={items} />
              {cursor ? (
                <Button
                  label="Mostrar mais"
                  variant="secondary"
                  onPress={() => void loadMore(cursor)}
                />
              ) : null}
              {failure ? <Notice tone="error" live="assertive" title={failure} /> : null}
              {neighborhoodFilterEnabled ? (
                <Text style={text.small}>Bairros: © colaboradores do OpenStreetMap</Text>
              ) : null}
            </View>
          );
        }}
      </ResourceView>
    </View>
  );
}
