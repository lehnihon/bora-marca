import type { ServiceCategory } from '@bora-marca/contracts';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Heading } from '../../components/Heading';
import { CategoryTiles } from '../../components/CategoryTiles';
import { Chips } from '../../components/Chips';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { useResource } from '../../hooks/useResource';
import {
  loadBusinesses,
  loadDayAvailability,
  loadDirectory,
  loadFavorites,
} from '../../lib/api/client-app';
import { nextDays } from '../../lib/dates';
import { LAUNCH_CITY } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { text, theme } from '../../lib/theme';
import { ProfessionalSearch } from '../home/ProfessionalSearch';
import { BusinessRow } from './BusinessRow';

const MODES = [
  { value: 'time', label: 'Por horário' },
  { value: 'pro', label: 'Por profissional' },
] as const;

type Mode = (typeof MODES)[number]['value'];

const step = { gap: theme.space[3] };

export function BookScreen({
  mode: initialMode,
  name,
}: {
  readonly mode?: string | undefined;
  readonly name?: string | undefined;
}) {
  const [mode, setMode] = useState<Mode>(initialMode === 'pro' ? 'pro' : 'time');
  const { resource, reload } = useResource('book-directory', loadDirectory);
  return (
    <Screen>
      <Heading title="Marcar" city={LAUNCH_CITY} />
      <Segmented label="Como marcar" options={MODES} value={mode} onChange={setMode} />
      <ResourceView resource={resource} loading="Carregando…" onRetry={reload}>
        {(data) =>
          !data ? (
            <Notice tone="info" title="Ainda não há cidade ativa" />
          ) : mode === 'time' ? (
            <ByTime
              citySlug={data.city.slug}
              timezone={data.city.timezone}
              categories={data.categories}
            />
          ) : (
            <ByProfessional citySlug={data.city.slug} name={name} />
          )
        }
      </ResourceView>
    </Screen>
  );
}

/** Só as categorias sem filhas, pelo próprio nome. */
const leaves = (categories: readonly ServiceCategory[]) =>
  categories
    .filter((item) => !categories.some((other) => other.parentSlug === item.slug))
    .map((item) => ({ value: item.slug, label: item.name }));

/** Categoria, dia, horário e quem está livre nele. */
function ByTime({
  citySlug,
  timezone,
  categories,
}: {
  readonly citySlug: string;
  readonly timezone: string;
  readonly categories: readonly ServiceCategory[];
}) {
  const [category, setCategory] = useState<string | null>(null);
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [days] = useState(() => nextDays(7, timezone));
  return (
    <View style={{ gap: theme.space[6] }}>
      <View style={step}>
        <Text style={text.heading} accessibilityRole="header">
          O que você quer marcar?
        </Text>
        <CategoryTiles
          label="Categoria"
          options={leaves(categories)}
          value={category}
          onChange={(value) => {
            setCategory(value);
            setTime(null);
          }}
        />
      </View>
      {category ? (
        <View style={step}>
          <Text style={text.heading} accessibilityRole="header">
            Que dia e horário?
          </Text>
          <Chips
            label="Dia"
            options={days.map((day) => ({ ...day, label: day.label.replace(' ', '\n') }))}
            value={date}
            onChange={(value) => {
              setDate(value);
              setTime(null);
            }}
          />
        </View>
      ) : null}
      {category && date ? (
        <Free
          key={`${category}:${date}`}
          citySlug={citySlug}
          category={category}
          date={date}
          time={time}
          onTime={setTime}
        />
      ) : null}
    </View>
  );
}

function Free({
  citySlug,
  category,
  date,
  time,
  onTime,
}: {
  readonly citySlug: string;
  readonly category: string;
  readonly date: string;
  readonly time: string | null;
  readonly onTime: (time: string) => void;
}) {
  const { resource, reload } = useResource(`free:${category}:${date}`, () =>
    loadDayAvailability(citySlug, category, date),
  );
  const hour = (local: string) => local.slice(11, 16);
  return (
    <ResourceView resource={resource} loading="Vendo os horários…" onRetry={reload}>
      {(items) => {
        const hours = [
          ...new Set(items.flatMap((item) => item.slots.map((slot) => hour(slot.localStart)))),
        ].sort();
        if (hours.length === 0) {
          return (
            <Notice tone="info" title="Ninguém com horário livre nesse dia. Escolha outra data." />
          );
        }
        const free = items.filter((item) =>
          item.slots.some((slot) => hour(slot.localStart) === time),
        );
        return (
          <View style={{ gap: theme.space[5] }}>
            <Chips
              label="Horário"
              options={hours.map((value) => ({ value, label: value }))}
              value={time}
              onChange={onTime}
            />
            {time && free.length > 0 ? (
              <View>
                <Text style={text.heading} accessibilityRole="header">
                  Quem está livre às {time}
                </Text>
                {free.map((item) => (
                  <BusinessRow
                    key={item.serviceId}
                    name={item.businessName}
                    logoUrl={item.logoUrl}
                    detail={`${item.serviceName} · ${String(item.durationMinutes)} min · ${formatPrice(item)}`}
                    slug={item.businessSlug}
                    preset={{ service: item.serviceId, date, time }}
                  />
                ))}
              </View>
            ) : null}
          </View>
        );
      }}
    </ResourceView>
  );
}

function ByProfessional({
  citySlug,
  name,
}: {
  readonly citySlug: string;
  readonly name?: string | undefined;
}) {
  const { resource, reload } = useResource(`professionals:${citySlug}`, async () => {
    const [businesses, favorites] = await Promise.all([loadBusinesses(citySlug), loadFavorites()]);
    return {
      professionals: businesses.filter((item) => item.bookable),
      favorites: favorites.map((item) => item.businessId),
    };
  });
  return (
    <ResourceView resource={resource} loading="Carregando os profissionais…" onRetry={reload}>
      {({ professionals, favorites }) => {
        const liked = (id: string) => favorites.includes(id);
        const term = name?.toLocaleLowerCase('pt-BR') ?? '';
        const shown = professionals
          .filter((item) => item.name.toLocaleLowerCase('pt-BR').includes(term))
          .sort((a, b) => Number(liked(b.id)) - Number(liked(a.id)));
        return (
          <View style={step}>
            <Text style={text.heading} accessibilityRole="header">
              Com quem?
            </Text>
            <ProfessionalSearch professionals={professionals} />
            {shown.length === 0 ? (
              <Notice tone="info" title="Nenhum profissional com agenda aberta encontrado" />
            ) : null}
            <View>
              {shown.map((item) => (
                <BusinessRow
                  key={item.id}
                  name={item.name}
                  logoUrl={item.logoUrl}
                  detail={
                    liked(item.id)
                      ? 'Favorito'
                      : item.services.map((service) => service.name).join(', ') || 'Agenda aberta'
                  }
                  slug={item.slug}
                />
              ))}
            </View>
          </View>
        );
      }}
    </ResourceView>
  );
}
