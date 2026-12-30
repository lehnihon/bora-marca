import type { ServiceCategory } from '@bora-marca/contracts';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Calendar } from '../../components/Calendar';
import { Heading } from '../../components/Heading';
import { CategoryTiles } from '../../components/CategoryTiles';
import { Chips } from '../../components/Chips';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { Step } from '../../components/Steps';
import { useResource } from '../../hooks/useResource';
import {
  loadBusinesses,
  loadCategoryDays,
  loadDayAvailability,
  loadDirectory,
  loadFavorites,
} from '../../lib/api/client-app';
import { preloadBookingOptions } from '../../lib/api/booking-options';
import { FROM_BOOK_TAB, useBookTabVersion } from '../../lib/book-tab';
import { dayLabel } from '../../lib/calendar';
import { nextDays } from '../../lib/dates';
import { formatPrice } from '../../lib/price';
import { useHideTabBar } from '../../lib/tab-bar';
import { text, theme } from '../../lib/theme';
import { ProfessionalSearch } from '../home/ProfessionalSearch';
import { BusinessRow } from './BusinessRow';

const MODES = [
  { value: 'time', label: 'Por horário' },
  { value: 'pro', label: 'Por profissional' },
] as const;

type Mode = (typeof MODES)[number]['value'];

const block = { gap: theme.space[3] };

const hour = (local: string) => local.slice(11, 16);

export function BookScreen({
  mode: initialMode,
  name,
}: {
  readonly mode?: string | undefined;
  readonly name?: string | undefined;
}) {
  const [mode, setMode] = useState<Mode>(initialMode === 'pro' ? 'pro' : 'time');
  const { resource, reload } = useResource('book-directory', loadDirectory);
  const version = useBookTabVersion();
  return (
    <Screen>
      <Heading title="Marcar" bell />
      <Segmented label="Como marcar" options={MODES} value={mode} onChange={setMode} />
      <ResourceView shape="tiles" resource={resource} loading="Carregando…" onRetry={reload}>
        {(data) =>
          !data ? (
            <Notice tone="info" title="Ainda não há cidade ativa" />
          ) : mode === 'time' ? (
            <ByTime
              key={version}
              citySlug={data.city.slug}
              timezone={data.city.timezone}
              categories={data.categories}
            />
          ) : (
            <ByProfessional key={version} citySlug={data.city.slug} name={name} />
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
  const [today] = useState(() => nextDays(1, timezone)[0]?.value ?? '');
  const step = !category ? 1 : !date ? 2 : !time ? 3 : 4;
  useHideTabBar(step > 1);
  const name = categories.find((item) => item.slug === category)?.name;
  const summary = [name, date ? dayLabel(date) : null, time].filter((item): item is string =>
    Boolean(item),
  );
  return (
    <Step
      current={step}
      total={5}
      title={
        step === 1
          ? 'O que você quer marcar?'
          : step === 2
            ? 'Que dia?'
            : step === 3
              ? 'Que horário?'
              : `Quem está livre às ${time ?? ''}`
      }
      summary={summary}
      onBack={
        step === 1
          ? undefined
          : () => {
              if (step === 4) setTime(null);
              else if (step === 3) setDate(null);
              else setCategory(null);
            }
      }
    >
      {!category ? (
        <CategoryTiles
          label="Categoria"
          options={leaves(categories)}
          onChange={(value) => {
            setCategory(value);
            setDate(null);
            setTime(null);
          }}
        />
      ) : !date ? (
        <Calendar
          today={today}
          value={null}
          loadKey={category}
          loadDays={(from, to) => loadCategoryDays(citySlug, category, from, to)}
          onSelect={setDate}
        />
      ) : (
        <Free
          key={`${category}:${date}`}
          citySlug={citySlug}
          category={category}
          date={date}
          time={time}
          onTime={setTime}
        />
      )}
    </Step>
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
  // Quem está na lista já tem os itens buscados antes do toque.
  const listed = resource.status === 'ready' && time ? resource.data : undefined;
  useEffect(() => {
    listed
      ?.filter((item) => item.slots.some((slot) => hour(slot.localStart) === time))
      .forEach((item) => {
        preloadBookingOptions(item.businessSlug);
      });
  }, [listed, time]);
  return (
    <ResourceView shape="chips" resource={resource} loading="Vendo os horários…" onRetry={reload}>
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
        if (!time) {
          return (
            <Chips
              label="Horário"
              options={hours.map((value) => ({ value, label: value }))}
              value={time}
              onChange={onTime}
            />
          );
        }
        return (
          <View>
            {free.map((item) => (
              <BusinessRow
                key={item.itemId}
                name={item.businessName}
                logoUrl={item.logoUrl}
                detail={[
                  item.itemName,
                  // Produto não tem duração: nada de "0 min".
                  item.durationMinutes > 0 ? `${String(item.durationMinutes)} min` : null,
                  formatPrice(item),
                ]
                  .filter(Boolean)
                  .join(' · ')}
                slug={item.businessSlug}
                // O horário já vai escolhido: a confirmação abre sem buscar a grade de novo.
                preset={{
                  items: `${item.itemId}:1`,
                  date,
                  startsAt: item.slots.find((slot) => hour(slot.localStart) === time)?.startsAt,
                  from: FROM_BOOK_TAB,
                }}
              />
            ))}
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
    <ResourceView
      shape="rows"
      resource={resource}
      loading="Carregando os profissionais…"
      onRetry={reload}
    >
      {({ professionals, favorites }) => {
        const liked = (id: string) => favorites.includes(id);
        const term = name?.toLocaleLowerCase('pt-BR') ?? '';
        const shown = professionals
          .filter((item) => item.name.toLocaleLowerCase('pt-BR').includes(term))
          .sort((a, b) => Number(liked(b.id)) - Number(liked(a.id)));
        return (
          <View style={block}>
            <Text style={text.heading} accessibilityRole="header">
              Com quem?
            </Text>
            <ProfessionalSearch professionals={professionals} from={FROM_BOOK_TAB} />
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
                      : item.items.map((service) => service.name).join(', ') || 'Agenda aberta'
                  }
                  slug={item.slug}
                  preset={{ from: FROM_BOOK_TAB }}
                  professional={item.professional}
                  medal={item.medal}
                />
              ))}
            </View>
          </View>
        );
      }}
    </ResourceView>
  );
}
