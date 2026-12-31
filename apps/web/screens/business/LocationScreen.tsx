'use client';

import {
  type BusinessLocation,
  businessLocationSchema,
  type LocationPin,
  type AddressReverse,
  addressReverseSchema,
  addressSearchSchema,
  type Coordinates,
  type Neighborhood,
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
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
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
import type { MapStart } from './MapPicker';
import { PinField } from './PinField';
import { DetailCard } from '../../components/Detail';

const CURRENT: Record<string, string> = {
  manual_pin: 'A distância na busca usa o ponto marcado no mapa.',
  device_gps: 'A distância na busca usa a posição capturada neste endereço.',
  neighborhood_centroid:
    'Hoje a distância usa o centro do bairro. Marque o ponto no mapa para salvar.',
};
/** Só para a cidade sem nenhum bairro cadastrado. */
const SOCORRO = { latitude: -22.5912, longitude: -46.5285 };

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
  const [store] = useState(() =>
    createBitStore<LocationFormValues>({
      initialValues: toLocationFormValues(location),
      fields: { postalCode: { mask: formMasks.cep } },
      validation: { resolver: zodResolver(locationFormSchema) },
    }),
  );

  const path = `/businesses/${encodeURIComponent(businessId)}/location`;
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

  async function submit(values: LocationFormValues) {
    try {
      const updated = await api.request(
        `/businesses/${businessId}/location`,
        businessLocationSchema,
        { method: 'PUT', body: toUpdateLocation(values) },
      );
      store.write.setValues(toLocationFormValues(updated), { rebase: true });
      setSource(updated.source);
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
        {(source && CURRENT[source]) ?? 'Marque no mapa onde fica o seu negócio.'}
      </p>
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
          <PinField
            findStart={findStart}
            findAddress={findTypedAddress}
            onPicked={(pin) => void fillAddress(pin)}
          />
          {suggestion?.addressLine1 ? (
            <div className="flex flex-col gap-2">
              <p role="status" className="text-sm text-ink-secondary">
                No ponto marcado: {suggestion.addressLine1}
              </p>
              <button
                type="button"
                onClick={() => {
                  store.write.setValues(replaceWithFound(store.read.getState().values, suggestion));
                  setSuggestion(null);
                }}
                className="inline-flex min-h-12 items-center justify-center rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              >
                Usar este endereço
              </button>
            </div>
          ) : null}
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
