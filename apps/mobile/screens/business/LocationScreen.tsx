import {
  type BusinessLocation,
  businessLocationSchema,
  type LocationPin,
  type AddressReverse,
  addressReverseSchema,
  addressSearchSchema,
  type Coordinates,
  managedBusinessSchema,
  type Neighborhood,
  neighborhoodSchema,
  citySchema,
  PAGE_LIMIT_MAX,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text } from 'react-native';

import {
  CepField,
  ComboboxField,
  Form,
  formMasks,
  RadioGroupField,
  TextField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { Button } from '../../components/Button';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text } from '../../lib/theme';
import {
  locationFormFields,
  locationFormSchema,
  fillFromPoint,
  replaceWithFound,
  type LocationFormValues,
  NO_NEIGHBORHOOD,
  toLocationFormValues,
  toUpdateLocation,
} from './location-form';
import type { LocationModule, MapStart } from './MapPicker';
import { PinField } from './PinField';
import { FormCard } from '../../components/FormCard';

const CURRENT: Record<string, string> = {
  manual_pin: 'A distância na busca usa o ponto marcado no mapa.',
  device_gps: 'A distância na busca usa a posição capturada neste endereço.',
  neighborhood_centroid:
    'Hoje a distância usa o centro do bairro. Marque o ponto no mapa para salvar.',
};
const all = `?limit=${String(PAGE_LIMIT_MAX)}`;
/** Só para a cidade sem nenhum bairro cadastrado. */
const SOCORRO = { latitude: -22.5912, longitude: -46.5285 };

export function LocationScreen({ businessId }: { readonly businessId: string }) {
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const { resource, reload } = useResource(`location:${businessId}`, async () => {
    const [location, business, { items: cities }] = await Promise.all([
      api.request(`${base}/location`, businessLocationSchema),
      api.request(`${base}/management`, managedBusinessSchema),
      api.requestPage(`/cities${all}`, citySchema),
    ]);
    const city = cities.find((item) => item.name === business.cityName);
    const neighborhoods = city
      ? (await api.requestPage(`/cities/${city.slug}/neighborhoods${all}`, neighborhoodSchema))
          .items
      : [];
    return { location, neighborhoods };
  });
  return (
    <Screen>
      <Heading
        back
        title="Onde você atende"
        info="O bairro aproxima você de quem procura por perto. Coordenadas nunca aparecem para os clientes."
      />
      <ResourceView
        shape="form"
        resource={resource}
        loading="Carregando o endereço…"
        onRetry={reload}
      >
        {(data) => <LocationForm path={`${base}/location`} {...data} />}
      </ResourceView>
    </Screen>
  );
}

function LocationForm({
  path,
  location,
  neighborhoods,
  loadLocation = () => import('expo-location'),
}: {
  readonly path: string;
  readonly location: BusinessLocation;
  readonly neighborhoods: readonly Neighborhood[];
  readonly loadLocation?: () => Promise<LocationModule>;
}) {
  const [source, setSource] = useState(location.source);
  const [store] = useState(() =>
    createBitStore<LocationFormValues>({
      initialValues: toLocationFormValues(location),
      fields: { postalCode: { mask: formMasks.cep } },
      validation: { resolver: zodResolver(locationFormSchema) },
    }),
  );

  const [suggestion, setSuggestion] = useState<AddressReverse | null>(null);

  async function searchStreet(street: string): Promise<Coordinates | null> {
    try {
      const found = await api.request(`${path}/search`, addressSearchSchema, {
        method: 'POST',
        body: { addressLine1: street },
      });
      return found.point;
    } catch {
      return null;
    }
  }

  /** O bairro; a partir dele o mapa procura a posição do aparelho e, sem ela, a rua. */
  function findStart(): MapStart {
    const slug = store.read.getState().values.neighborhood;
    const neighborhood =
      neighborhoods.find((item) => item.slug === slug) ??
      neighborhoods.find((item) => item.slug === 'centro') ??
      neighborhoods[0];
    return { center: neighborhood?.center ?? SOCORRO, exact: false };
  }

  /** A rua digitada, enquanto não é a do ponto já gravado. */
  function findTypedAddress(hasPin: boolean) {
    const street = store.read.getState().values.addressLine1.trim();
    if (!street || (hasPin && street === (location.addressLine1 ?? ''))) return undefined;
    return () => searchStreet(street);
  }

  /** O ponto confirmado preenche os campos vazios; a pessoa ainda pode trocar. */
  async function fillAddress(pin: LocationPin) {
    setSuggestion(null);
    try {
      const found = await api.request(`${path}/reverse`, addressReverseSchema, {
        method: 'POST',
        body: { latitude: pin.latitude, longitude: pin.longitude },
      });
      const filled = fillFromPoint(store.read.getState().values, found);
      store.write.setValues(filled.values);
      if (filled.suggestion) setSuggestion(found);
    } catch {
      // Sem o endereço do ponto, os campos continuam para a pessoa preencher.
    }
  }

  return (
    <>
      <Text style={text.small}>
        {(source && CURRENT[source]) ?? 'Marque no mapa onde fica o seu negócio.'}
      </Text>
      <Form
        store={store}
        onSubmit={async (values) => {
          try {
            const updated = await api.request(path, businessLocationSchema, {
              method: 'PUT',
              body: toUpdateLocation(values),
            });
            store.write.setValues(toLocationFormValues(updated), { rebase: true });
            setSource(updated.source);
            return undefined;
          } catch (error) {
            return mapSubmitError(error, {
              fields: locationFormFields,
              pathMap: { neighborhoodSlug: 'neighborhood' },
            });
          }
        }}
        successMessage="Endereço salvo"
        submitLabel="Salvar endereço"
        pendingLabel="Salvando…"
      >
        <FormCard title="Endereço">
          <ComboboxField
            name="neighborhood"
            label="Bairro"
            options={[
              { value: NO_NEIGHBORHOOD, label: 'Não informar' },
              ...neighborhoods
                .map((item) => ({ value: item.slug, label: item.name }))
                .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR')),
            ]}
          />
          <CepField name="postalCode" label="CEP" optional />
          <TextField name="addressLine1" label="Rua e número" optional />
          <TextField name="addressLine2" label="Complemento ou referência" optional />
          <PinField
            findStart={findStart}
            findAddress={findTypedAddress}
            loadLocation={loadLocation}
            onPicked={(pin) => void fillAddress(pin)}
          />
          {suggestion?.addressLine1 ? (
            <>
              <Text style={text.small} accessibilityLiveRegion="polite">
                No ponto marcado: {suggestion.addressLine1}
              </Text>
              <Button
                label="Usar este endereço"
                variant="secondary"
                onPress={() => {
                  store.write.setValues(replaceWithFound(store.read.getState().values, suggestion));
                  setSuggestion(null);
                }}
              />
            </>
          ) : null}
          <RadioGroupField
            name="visibility"
            label="Quem vê o endereço"
            options={[
              { value: 'neighborhood_only', label: 'Só quem tiver atendimento marcado' },
              { value: 'exact', label: 'Qualquer pessoa que veja o meu perfil' },
            ]}
          />
        </FormCard>
      </Form>
      <Text style={text.small}>Bairros: © colaboradores do OpenStreetMap</Text>
    </>
  );
}
