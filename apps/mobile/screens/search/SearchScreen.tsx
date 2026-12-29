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
import { useBitField } from '@lehnihon/bit-form/react-native';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Heading } from '../../components/Heading';
import { ViewerLocation } from '../../components/ViewerLocation';
import { Button } from '../../components/Button';
import { ComboboxField, Form, SelectField } from '../../components/form';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { loadFavorites } from '../../lib/api/client-app';
import { describeApiError } from '../../lib/api/errors';
import { readTerm } from '../../lib/category-options';
import { neighborhoodFilterEnabled } from '../../lib/features';
import { text, theme } from '../../lib/theme';
import { withOrigin } from '../../lib/viewer-origin';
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

export function SearchScreen({ category }: { readonly category?: string | undefined }) {
  const { resource, reload } = useResource('directory', loadDirectory);
  return (
    <Screen>
      <Heading title="Buscar" bell />
      <ResourceView shape="form" resource={resource} loading="Carregando a busca…" onRetry={reload}>
        {({ cities, categories }) =>
          cities[0] ? (
            <CitySearch
              cities={cities}
              initialCity={cities[0]}
              categories={categories}
              category={category}
            />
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
  category,
}: {
  readonly category?: string | undefined;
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
      <CityResults key={city.id} city={city} categories={categories} category={category} />
    </View>
  );
}

function CityResults({
  city,
  categories,
  category,
}: {
  readonly category?: string | undefined;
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
  // Categoria escolhida no Início já chega aplicada.
  const [start] = useState<SearchFormValues>(() => {
    const chosen = categoryOptions(categories).find((item) => item.value === category);
    const empty = initialSearch(city.slug);
    return chosen ? { ...empty, term: chosen.label, category: chosen.value } : empty;
  });
  const [filters, setFilters] = useState<SearchFormValues>(start);
  const [showFilters, setShowFilters] = useState(false);
  const [store] = useState(() =>
    createBitStore<SearchFormValues>({
      initialValues: start,
      validation: { resolver: zodResolver(searchFormSchema) },
    }),
  );

  const chosenTerm = (term: string) => {
    const chosen = readTerm(term, categoryOptions(categories));
    return { q: chosen.q ?? '', category: chosen.category ?? ANY };
  };
  const apply = (term: string) => {
    setFilters((current) => ({ ...current, term, ...chosenTerm(term) }));
  };

  return (
    <ResourceView
      shape="form"
      resource={neighborhoods.resource}
      loading="Carregando a busca…"
      onRetry={neighborhoods.reload}
    >
      {(items: Neighborhood[]) => (
        <View style={{ gap: theme.space[6] }}>
          <Form
            store={store}
            onSubmit={(values) => {
              apply(values.term);
              setFilters((current) => ({ ...current, ...values, ...chosenTerm(values.term) }));
              setShowFilters(false);
              return Promise.resolve(undefined);
            }}
            hideSubmit={!showFilters}
            submitLabel="Buscar"
            pendingLabel="Buscando…"
          >
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: theme.space[2] }}>
              <View style={{ flex: 1 }}>
                <ComboboxField
                  name="term"
                  label="Buscar serviço, produto ou nome"
                  labelHidden
                  placeholder="Buscar ou escolher serviço"
                  allowCustom
                  options={categoryOptions(categories).map((item) => ({
                    value: item.label,
                    label: item.label,
                  }))}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Filtros avançados"
                accessibilityState={{ expanded: showFilters }}
                onPress={() => {
                  setShowFilters(!showFilters);
                }}
                style={{
                  width: 52,
                  height: 52,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: theme.color.borderStrong,
                  borderRadius: theme.radius.md,
                  backgroundColor: showFilters ? theme.color.brandPrimary : theme.color.raised,
                }}
              >
                <Icon
                  name="options-outline"
                  color={showFilters ? theme.color.inverse : theme.color.ink}
                />
              </Pressable>
            </View>
            <SearchOnChoice onChoose={apply} />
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

/** Escolher ou digitar um termo já busca, sem botão. */
function SearchOnChoice({ onChoose }: { readonly onChoose: (term: string) => void }) {
  const value: unknown = useBitField('term').value;
  const term = typeof value === 'string' ? value : '';
  const previous = useRef(term);
  useEffect(() => {
    if (previous.current === term) return;
    previous.current = term;
    onChoose(term);
  }, [term, onChoose]);
  return null;
}

function Results({
  citySlug,
  filters,
}: {
  readonly citySlug: string;
  readonly filters: SearchFormValues;
}) {
  const fetchPage = async (cursor?: string) =>
    api.requestPage(
      await withOrigin(`/cities/${citySlug}/businesses?${searchQuery(filters, cursor)}`),
      businessSummarySchema,
    );
  const first = useResource(searchQuery(filters), () => fetchPage());
  const [more, setMore] = useState<{
    readonly items: BusinessSummary[];
    readonly cursor: string | null;
  } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const liked = useResource('search-favorites', loadFavorites).resource;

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
        Profissionais
      </Text>
      <ViewerLocation
        city={citySlug}
        onChange={() => {
          setMore(null);
          first.reload();
        }}
      />
      <ResourceView
        shape="rows"
        resource={first.resource}
        loading="Buscando…"
        onRetry={first.reload}
      >
        {(data) => {
          const cursor = more ? more.cursor : data.page.nextCursor;
          const items = [...data.items, ...(more?.items ?? [])];
          return items.length === 0 ? (
            <Notice tone="info" title="Ninguém encontrado com esses filtros">
              Mude um filtro ou o termo da busca.
            </Notice>
          ) : (
            <View style={{ gap: theme.space[3] }}>
              {items.some((item) => item.professional) ? (
                <Text style={text.small}>
                  “Destaque” é um benefício do plano Profissional Plus, com mais peso na ordem. Não
                  é verificação.
                </Text>
              ) : null}
              <BusinessList
                items={items}
                favorites={
                  liked.status === 'ready' ? liked.data.map((item) => item.businessId) : []
                }
              />
              {cursor ? (
                <Button label="Mostrar mais" variant="secondary" onPress={() => loadMore(cursor)} />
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
