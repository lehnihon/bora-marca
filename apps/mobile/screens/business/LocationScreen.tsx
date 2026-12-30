import {
  type BusinessLocation,
  businessLocationSchema,
  managedBusinessSchema,
  type Neighborhood,
  neighborhoodSchema,
  citySchema,
  PAGE_LIMIT_MAX,
  type UpdateBusinessLocation,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import type * as ExpoLocation from 'expo-location';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '../../components/Button';
import {
  CepField,
  ComboboxField,
  Form,
  formMasks,
  RadioGroupField,
  TextField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text } from '../../lib/theme';
import {
  locationFormFields,
  locationFormSchema,
  type LocationFormValues,
  NO_NEIGHBORHOOD,
  toLocationFormValues,
  toUpdateLocation,
} from './location-form';
import { FormCard } from '../../components/FormCard';

type Gps = UpdateBusinessLocation['gps'];
type LocationModule = typeof ExpoLocation;

const CURRENT: Record<string, string> = {
  device_gps: 'A distância na busca usa a posição capturada neste endereço.',
  neighborhood_centroid: 'A distância na busca usa o centro aproximado do bairro.',
};
const all = `?limit=${String(PAGE_LIMIT_MAX)}`;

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
  const [gps, setGps] = useState<Gps>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [store] = useState(() =>
    createBitStore<LocationFormValues>({
      initialValues: toLocationFormValues(location),
      fields: { postalCode: { mask: formMasks.cep } },
      validation: { resolver: zodResolver(locationFormSchema) },
    }),
  );

  // Só pede a posição quando a pessoa toca no botão; o sistema ainda pergunta antes.
  async function locate() {
    setGpsError(null);
    setLocating(true);
    try {
      const Location = await loadLocation();
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('denied');
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      setGps({
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracyM: Math.round(coords.accuracy ?? 0),
      });
    } catch {
      setGpsError('Não foi possível obter a posição. Você pode salvar só com o bairro.');
    } finally {
      setLocating(false);
    }
  }

  return (
    <>
      <Text style={text.small}>
        {(source && CURRENT[source]) ?? 'Sem bairro, a busca não mostra distância.'}
      </Text>
      <Button
        label={locating ? 'Obtendo a posição…' : 'Usar minha posição atual'}
        variant="secondary"
        hint="Toque estando no endereço do negócio; a posição só é gravada ao salvar"
        onPress={() => {
          if (!locating) void locate();
        }}
      />
      {gps ? (
        <Notice tone="info" title="Posição capturada">
          Precisão de cerca de {String(gps.accuracyM)} metros. Salve para gravar.
        </Notice>
      ) : null}
      {gpsError ? <Notice tone="warning" title={gpsError} /> : null}
      <Form
        store={store}
        onSubmit={async (values) => {
          try {
            const updated = await api.request(path, businessLocationSchema, {
              method: 'PUT',
              body: toUpdateLocation(values, gps),
            });
            store.write.setValues(toLocationFormValues(updated), { rebase: true });
            setSource(updated.source);
            setGps(null);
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
