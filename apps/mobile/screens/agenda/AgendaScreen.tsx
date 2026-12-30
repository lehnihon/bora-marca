import { type Agenda, agendaSchema, type Appointment } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { StatusBadge } from '../../components/StatusBadge';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { CheckboxField, Form, SelectField } from '../../components/form';
import { Heading } from '../../components/Heading';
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
import { OperationalAlertsForm } from './OperationalAlertsForm';
import { useRouter } from '../../lib/router';

function byDay(items: readonly Appointment[]) {
  const days = new Map<string, Appointment[]>();
  for (const item of items) {
    const label = formatDay(item.startsAt, item.timezone);
    days.set(label, [...(days.get(label) ?? []), item]);
  }
  return [...days];
}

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
  // O fuso do negócio só chega com a primeira resposta; a data inicial usa o de São Paulo (padrão do produto).
  const router = useRouter();
  const current = date ?? todayIn('America/Sao_Paulo');
  const range = agendaRange(view, current);
  const query = agendaQuery(range, filters);
  const { resource, reload } = useResource(`${businessId}?${query}`, () =>
    api.request(`/me/businesses/${encodeURIComponent(businessId)}/agenda?${query}`, agendaSchema),
  );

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
        <View style={{ flexDirection: 'row', gap: theme.space[2], flexWrap: 'wrap' }}>
          <Button
            label="Anterior"
            variant="text"
            compact
            onPress={() => {
              setDate(range.previous);
            }}
          />
          <Button
            label="Hoje"
            variant="text"
            compact
            onPress={() => {
              setDate(null);
            }}
          />
          <Button
            label="Próximo"
            variant="text"
            compact
            onPress={() => {
              setDate(range.next);
            }}
          />
        </View>
      </View>
      <Button
        label="Bloqueios e folgas"
        variant="secondary"
        onPress={() => {
          router.push({ pathname: '/blocks/[businessId]', params: { businessId } });
        }}
      />
      <ResourceView
        shape="agenda"
        resource={resource}
        loading="Carregando a agenda…"
        onRetry={reload}
      >
        {(agenda) => (
          <AgendaBody
            businessId={businessId}
            agenda={agenda}
            from={range.from}
            days={range.days}
            filters={filters}
            onFilters={setFilters}
          />
        )}
      </ResourceView>
    </Screen>
  );
}

function AgendaBody({
  businessId,
  agenda,
  from,
  days,
  filters,
  onFilters,
}: {
  readonly businessId: string;
  readonly agenda: Agenda;
  readonly from: string;
  readonly days: number;
  readonly filters: AgendaFilterValues;
  readonly onFilters: (values: AgendaFilterValues) => void;
}) {
  const router = useRouter();
  const [store] = useState(() =>
    createBitStore<AgendaFilterValues>({
      initialValues: filters,
      validation: { resolver: zodResolver(agendaFilterSchema) },
    }),
  );
  return (
    <View style={{ gap: theme.space[5] }}>
      <Text style={text.small}>
        {agenda.businessName} · {from.split('-').reverse().join('/')},{' '}
        {days === 1 ? '1 dia' : `${String(days)} dias`} · horários no fuso do negócio
      </Text>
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
      {agenda.appointments.length === 0 ? (
        <Notice tone="info" title="Nenhum horário neste período" />
      ) : (
        byDay(agenda.appointments).map(([day, items]) => (
          <View key={day} style={{ gap: theme.space[3] }}>
            <Text style={text.heading} accessibilityRole="header">
              {day}
            </Text>
            {items.map((item) => (
              <Card key={item.id}>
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
                <Button
                  label="Ver detalhes"
                  variant="secondary"
                  hint={`${item.itemName}, ${formatTime(item.startsAt, item.timezone)}`}
                  onPress={() => {
                    router.push({
                      pathname: '/appointments/[appointmentId]',
                      params: { appointmentId: item.id },
                    });
                  }}
                />
              </Card>
            ))}
          </View>
        ))
      )}
      {agenda.operationalAlerts === null ? null : (
        <OperationalAlertsForm businessId={businessId} enabled={agenda.operationalAlerts} />
      )}
    </View>
  );
}
