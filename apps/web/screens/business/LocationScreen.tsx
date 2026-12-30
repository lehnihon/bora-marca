'use client';

import {
  type BusinessLocation,
  businessLocationSchema,
  type Neighborhood,
  type UpdateBusinessLocation,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import {
  CepField,
  ComboboxField,
  Form,
  formMasks,
  RadioGroupField,
  TextField,
} from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import {
  locationFormFields,
  locationFormSchema,
  type LocationFormValues,
  NO_NEIGHBORHOOD,
  toLocationFormValues,
  toUpdateLocation,
} from './location-form';
import { DetailCard } from '../../components/Detail';

type Gps = UpdateBusinessLocation['gps'];

const CURRENT: Record<string, string> = {
  device_gps: 'A distância na busca usa a posição capturada neste endereço.',
  neighborhood_centroid: 'A distância na busca usa o centro aproximado do bairro.',
};

export function LocationScreen({
  businessId,
  location,
  neighborhoods,
}: {
  readonly businessId: string;
  readonly location: BusinessLocation;
  readonly neighborhoods: readonly Neighborhood[];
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

  // Só pede a posição quando a pessoa aperta o botão; o navegador ainda pergunta antes.
  function locate() {
    setGpsError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGps({
          latitude: coords.latitude,
          longitude: coords.longitude,
          accuracyM: Math.round(coords.accuracy),
        });
        setLocating(false);
      },
      () => {
        setGpsError('Não foi possível obter a posição. Você pode salvar só com o bairro.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15_000 },
    );
  }

  async function submit(values: LocationFormValues) {
    try {
      const updated = await api.request(
        `/businesses/${businessId}/location`,
        businessLocationSchema,
        { method: 'PUT', body: toUpdateLocation(values, gps) },
      );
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
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        back={`${routes.business}/${businessId}`}
        id="location-title"
        title="Onde você atende"
        info="O bairro aproxima você de quem procura por perto. Coordenadas nunca aparecem para os clientes."
      />
      <p className="text-ink-secondary">
        {(source && CURRENT[source]) ?? 'Sem bairro, a busca não mostra distância.'}
      </p>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={locate}
          disabled={locating}
          className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {locating ? 'Obtendo a posição…' : 'Usar minha posição atual'}
        </button>
        <p className="text-sm text-ink-secondary">
          Opcional. Toque estando no endereço do negócio; a posição só é gravada ao salvar.
        </p>
        {gps ? (
          <Notice tone="info" role="status" title="Posição capturada">
            Precisão de cerca de {String(gps.accuracyM)} metros. Salve para gravar.
          </Notice>
        ) : null}
        {gpsError ? <Notice tone="warning" role="status" title={gpsError} /> : null}
      </div>
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="location-title"
        successMessage="Endereço salvo"
        submitLabel="Salvar endereço"
        pendingLabel="Salvando…"
      >
        <DetailCard title="Endereço">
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
          <TextField
            name="addressLine1"
            label="Rua e número"
            optional
            autoComplete="address-line1"
          />
          <TextField
            name="addressLine2"
            label="Complemento ou referência"
            optional
            autoComplete="address-line2"
          />
          <RadioGroupField
            name="visibility"
            label="Quem vê o endereço"
            options={[
              { value: 'neighborhood_only', label: 'Só quem tiver atendimento marcado' },
              { value: 'exact', label: 'Qualquer pessoa que veja o meu perfil' },
            ]}
          />
        </DetailCard>
      </Form>
      <p className="text-sm text-ink-secondary">Bairros: © colaboradores do OpenStreetMap</p>
    </div>
  );
}
