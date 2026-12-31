import { type Agenda, agendaSchema, type Appointment } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '../../components/StatusBadge';
import { Card } from '../../components/Card';
import { Sheet } from '../../components/Sheet';
import { Button } from '../../components/Button';
import { CheckboxField, Form, SelectField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Icon } from '../../components/Icon';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Segmented } from '../../components/Segmented';
import { useResource } from '../../hooks/useResource';
import { AGENDA_VIEWS, type AgendaView, agendaRange, todayIn } from '../../lib/agenda-range';
import { api } from '../../lib/api/client';
import { formatDay, formatTime, statusText } from '../../lib/appointments';
import { appointmentTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import {
  agendaFilterSchema,
  type AgendaFilterValues,
  agendaQuery,
  initialAgendaFilters,
  STATUS_OPTIONS,
  withAll,
} from './agenda-form';
import { useRouter } from '../../lib/router';

function byDay(items: readonly Appointment[]) {
  const days = new Map<string, Appointment[]>();
  for (const item of items) {
    const label = formatDay(item.startsAt, item.timezone);
    days.set(label, [...(days.get(label) ?? []), item]);
  }
  return [...days];
}

const short = (date: string) => date.split('-').reverse().slice(0, 2).join('/');
const monthOf = new Intl.DateTimeFormat('pt-BR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** O que está à vista: o dia, o intervalo da semana ou o mês. */
function rangeLabel(view: AgendaView, range: { readonly from: string; readonly days: number }) {
  if (view === 'month') return monthOf.format(new Date(`${range.from}T12:00:00Z`));
  if (view === 'day') return range.from.split('-').reverse().join('/');
  const end = new Date(`${range.from}T12:00:00Z`);
  end.setUTCDate(end.getUTCDate() + range.days - 1);
  return `${short(range.from)} a ${short(end.toISOString().slice(0, 10))}`;
}

/** Quantos filtros saíram do padrão. */
const activeFilters = (filters: AgendaFilterValues) =>
  (Object.keys(initialAgendaFilters) as (keyof AgendaFilterValues)[]).filter(
    (key) => filters[key] !== initialAgendaFilters[key],
  ).length;

/**
 * Agenda de quem atende: lista por dia, com visões dia/semana/mês, escopo e filtros autorizados pela API.
 * O mês navega por lista (sem grade), porque a lista é a alternativa acessível e cabe em qualquer largura.
 */
export function AgendaScreen({
  businessId,
  bell = false,
}: {
  readonly businessId: string;
  /** Aberta como aba: o sino fica ao lado do título. */
  readonly bell?: boolean;
}) {
  const [view, setView] = useState<AgendaView>('day');
  const [date, setDate] = useState<string | null>(null);
  const [filters, setFilters] = useState<AgendaFilterValues>(initialAgendaFilters);
  const [filtering, setFiltering] = useState(false);
  const active = activeFilters(filters);
  // O fuso do negócio só chega com a primeira resposta; a data inicial usa o de São Paulo (padrão do produto).
  const router = useRouter();
  const current = date ?? todayIn('America/Sao_Paulo');
  const range = agendaRange(view, current);
  const query = agendaQuery(range, filters);
  const { resource, reload } = useResource(`${businessId}?${query}`, () =>
    api.request(`/me/businesses/${encodeURIComponent(businessId)}/agenda?${query}`, agendaSchema),
  );
  // Voltando do detalhe, a situação pode ter mudado.
  useFocusEffect(reload);

  return (
    <Screen>
      <Heading back={!bell} title="Agenda" bell={bell} />
      <View accessibilityRole="toolbar" style={{ gap: theme.space[2] }}>
        <Segmented
          label="Período"
          options={(Object.keys(AGENDA_VIEWS) as AgendaView[]).map((key) => ({
            value: key,
            label: AGENDA_VIEWS[key],
          }))}
          value={view}
          onChange={setView}
        />
        <View style={styles.navigation}>
          <Arrow
            icon="chevron-back"
            label="Anterior"
            onPress={() => {
              setDate(range.previous);
            }}
          />
          <Text style={[text.heading, styles.range]}>{rangeLabel(view, range)}</Text>
          <Arrow
            icon="chevron-forward"
            label="Próximo"
            onPress={() => {
              setDate(range.next);
            }}
          />
        </View>
        <View style={styles.tools}>
          <Button
            label="Hoje"
            variant="text"
            compact
            onPress={() => {
              setDate(null);
            }}
          />
          <Button
            label="Bloqueios e folgas"
            variant="text"
            compact
            onPress={() => {
              router.push({ pathname: '/blocks/[businessId]', params: { businessId } });
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={active > 0 ? `Filtros (${String(active)})` : 'Filtros'}
            onPress={() => {
              setFiltering(true);
            }}
            style={styles.arrow}
          >
            <Icon name="options-outline" size={20} color={theme.color.brandPrimary} />
            {active > 0 ? (
              <View style={styles.badge}>
                <Text style={styles.count}>{active}</Text>
              </View>
            ) : null}
          </Pressable>
        </View>
      </View>
      <ResourceView
        shape="agenda"
        resource={resource}
        loading="Carregando a agenda…"
        onRetry={reload}
      >
        {(agenda) => (
          <View style={{ gap: theme.space[5] }}>
            {filtering ? (
              <Sheet
                title="Filtros"
                onClose={() => {
                  setFiltering(false);
                }}
              >
                <Filters
                  agenda={agenda}
                  filters={filters}
                  onFilters={(values) => {
                    setFilters(values);
                    setFiltering(false);
                  }}
                />
                {active > 0 ? (
                  <Button
                    label="Limpar filtros"
                    variant="secondary"
                    onPress={() => {
                      setFilters(initialAgendaFilters);
                      setFiltering(false);
                    }}
                  />
                ) : null}
              </Sheet>
            ) : null}
            <AgendaBody agenda={agenda} />
          </View>
        )}
      </ResourceView>
    </Screen>
  );
}

function Arrow({
  icon,
  label,
  onPress,
}: {
  readonly icon: 'chevron-back' | 'chevron-forward';
  readonly label: string;
  readonly onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.arrow}
    >
      <Icon name={icon} size={20} color={theme.color.brandPrimary} />
    </Pressable>
  );
}

function Filters({
  agenda,
  filters,
  onFilters,
}: {
  readonly agenda: Agenda;
  readonly filters: AgendaFilterValues;
  readonly onFilters: (values: AgendaFilterValues) => void;
}) {
  const [store] = useState(() =>
    createBitStore<AgendaFilterValues>({
      initialValues: filters,
      validation: { resolver: zodResolver(agendaFilterSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={(values) => {
        onFilters({ ...values });
        return Promise.resolve(undefined);
      }}
      submitLabel="Filtrar"
      pendingLabel="Filtrando…"
    >
      {agenda.canSeeAll && agenda.staff.length > 0 ? (
        <SelectField
          name="staffId"
          label="Profissional"
          optional
          options={withAll('Todos os profissionais', agenda.staff)}
        />
      ) : null}
      <SelectField
        name="itemId"
        label="Serviço"
        optional
        options={withAll('Todos os serviços', agenda.items)}
      />
      {agenda.locations.length > 1 ? (
        <SelectField
          name="locationId"
          label="Unidade"
          optional
          options={withAll('Todas as unidades', agenda.locations)}
        />
      ) : null}
      <SelectField name="status" label="Situação" optional options={STATUS_OPTIONS} />
      <CheckboxField name="mine" label="Só os horários atribuídos a mim" />
    </Form>
  );
}

function AgendaBody({ agenda }: { readonly agenda: Agenda }) {
  const router = useRouter();
  return (
    <View style={{ gap: theme.space[5] }}>
      {agenda.appointments.length === 0 ? (
        <Notice tone="info" title="Nenhum horário neste período" />
      ) : (
        byDay(agenda.appointments).map(([day, items]) => (
          <View key={day} style={{ gap: theme.space[3] }}>
            <Text style={text.heading} accessibilityRole="header">
              {day}
            </Text>
            {items.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Abrir horário: ${formatTime(item.startsAt, item.timezone)}, ${item.itemName}, ${item.customerName ?? 'Cliente'}, ${statusText(item)}`}
                onPress={() => {
                  router.push({
                    pathname: '/appointments/[appointmentId]',
                    params: { appointmentId: item.id },
                  });
                }}
              >
                <Card>
                  <Text style={text.label}>
                    {formatTime(item.startsAt, item.timezone)} às{' '}
                    {formatTime(item.endsAt, item.timezone)} · {item.itemName}
                  </Text>
                  <Text style={text.body}>
                    {item.customerName ?? 'Cliente'}
                    {item.staffName ? ` · ${item.staffName}` : ''}
                  </Text>
                  {/* A situação é sempre texto; conflito e pendência não dependem de cor. */}
                  <StatusBadge tone={appointmentTone(item.status)} label={statusText(item)} />
                </Card>
              </Pressable>
            ))}
          </View>
        ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  navigation: { flexDirection: 'row', alignItems: 'center', gap: theme.space[2] },
  range: { flex: 1, textAlign: 'center' },
  arrow: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    borderRadius: theme.target.minSize / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    backgroundColor: theme.color.raised,
  },
  tools: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 20,
    alignItems: 'center',
    borderRadius: 10,
    backgroundColor: theme.color.action,
  },
  count: { ...text.small, color: theme.color.inverse },
});
