import {
  type Appointment,
  type AppointmentAction,
  appointmentSchema,
  bookingOptionsSchema,
} from '@bora-marca/contracts';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { StatusBadge } from '../../components/StatusBadge';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { recordShortcutOpened } from '../../lib/api/events';
import { formatWhen, PAYMENT_LABEL, shareUrl, statusText } from '../../lib/appointments';
import { formatPrice } from '../../lib/price';
import { appointmentTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import { ReviewSection } from '../reviews/ReviewSection';
import { TrackingSection } from '../tracking/TrackingSection';
import { ReasonForm, ReassignForm, RescheduleForm, send } from './ActionForms';

const BUTTONS: Partial<Record<AppointmentAction, string>> = {
  confirm: 'Confirmar horário',
  start: 'Iniciar atendimento',
  complete: 'Concluir atendimento',
  no_show: 'Registrar ausência',
  report_paid: 'Declarar pagamento feito',
};

const SECTIONS: Partial<Record<AppointmentAction, string>> = {
  reschedule: 'Propor outro horário',
  reassign: 'Trocar profissional',
  reject: 'Recusar',
  cancel: 'Cancelar',
  dispute: 'Contestar',
};

export function AppointmentScreen({ appointmentId }: { readonly appointmentId: string }) {
  const { resource, reload } = useResource(appointmentId, () =>
    api.request(`/appointments/${encodeURIComponent(appointmentId)}`, appointmentSchema),
  );
  return (
    <Screen>
      <ResourceView resource={resource} loading="Carregando o horário…" onRetry={reload}>
        {(appointment) => <Details key={appointment.id} initial={appointment} />}
      </ResourceView>
    </Screen>
  );
}

function Details({ initial }: { readonly initial: Appointment }) {
  const [item, setItem] = useState(initial);
  const [open, setOpen] = useState<AppointmentAction | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A lista de quem atende o serviço só interessa a quem pode trocar o profissional.
  const staff = useStaff(item);

  function done(next: Appointment) {
    setItem(next);
    setOpen(null);
    setError(null);
  }

  async function run(path: string, body?: unknown) {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      done(await send(item.id, path, body));
    } catch (caught) {
      setError(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  const rows: [string, string | null][] = [
    [
      item.role === 'provider' ? 'Cliente' : 'Negócio',
      item.role === 'provider'
        ? [item.customerName, item.customerPhone].filter(Boolean).join(' · ')
        : item.businessName,
    ],
    ['Profissional', item.staffName],
    ['Duração', `${String(item.durationMinutes)} minutos`],
    ['Valor de referência', formatPrice(item)],
    [
      'Pagamento direto',
      item.paymentStatus === 'reported_paid'
        ? `${PAYMENT_LABEL[item.paymentMethod]} · declarado como pago (sem verificação)`
        : PAYMENT_LABEL[item.paymentMethod],
    ],
    ['Endereço', item.address],
    ['Observações', item.notes],
    ['Cancelamento', item.cancellationPolicy],
    ['Motivo', item.statusReason],
  ];

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading title={item.serviceName} lead={formatWhen(item.startsAt, item.timezone)} />
      <View accessibilityLiveRegion="polite">
        <StatusBadge tone={appointmentTone(item.status)} label={statusText(item)} />
      </View>
      {error ? <Notice tone="error" live="assertive" title={error} /> : null}
      <Card>
        {rows.map(([term, value]) =>
          value ? (
            <View key={term} accessible>
              <Text style={text.small}>{term}</Text>
              <Text style={text.body}>{value}</Text>
            </View>
          ) : null,
        )}
      </Card>
      {item.status === 'completed' && item.role === 'customer' ? (
        <ReviewSection sourceType="appointment" sourceId={item.id} />
      ) : null}
      {item.status === 'confirmed' && item.role === 'customer' ? (
        <Button
          label="Compartilhar no WhatsApp"
          variant="secondary"
          onPress={() => {
            recordShortcutOpened('appointment', item.id);
            void Linking.openURL(shareUrl(item));
          }}
        />
      ) : null}
      {item.proposal ? (
        <View style={{ gap: theme.space[3] }}>
          <Text style={text.body}>
            {item.proposal.byMe ? 'Você propôs' : 'Foi proposto'} o horário{' '}
            {formatWhen(item.proposal.startsAt, item.timezone)}. O horário atual continua valendo
            até a resposta.
          </Text>
          {item.actions.includes('decide_reschedule') ? (
            <>
              <Button
                label="Aceitar novo horário"
                onPress={() => void run('reschedule/decision', { decision: 'accept' })}
              />
              <Button
                label="Manter o atual"
                variant="secondary"
                onPress={() => void run('reschedule/decision', { decision: 'reject' })}
              />
            </>
          ) : null}
        </View>
      ) : null}
      <TrackingSection
        key={item.status}
        source={`/appointments/${item.id}`}
        canStart={item.actions.includes('on_the_way')}
        show={item.status === 'on_the_way'}
        onStart={(trackingConsentVersion) =>
          void run('transitions', { action: 'on_the_way', reason: null, trackingConsentVersion })
        }
      />
      {item.actions.map((action) =>
        action !== 'on_the_way' && BUTTONS[action] ? (
          <Button
            key={action}
            label={BUTTONS[action]}
            onPress={() =>
              void (action === 'report_paid'
                ? run('payment-report')
                : run('transitions', { action, reason: null }))
            }
          />
        ) : null,
      )}
      {item.actions.map((action) =>
        SECTIONS[action] && (action !== 'reassign' || staff.length > 1) ? (
          <Button
            key={action}
            variant={action === 'cancel' || action === 'reject' ? 'danger' : 'secondary'}
            label={SECTIONS[action]}
            hint={open === action ? 'Fecha o formulário' : 'Abre o formulário'}
            onPress={() => {
              setOpen(open === action ? null : action);
            }}
          />
        ) : null,
      )}
      {open === 'cancel' || open === 'reject' || open === 'dispute' ? (
        <ReasonForm key={open} action={open} appointmentId={item.id} onDone={done} />
      ) : null}
      {open === 'reassign' ? (
        <ReassignForm appointmentId={item.id} staff={staff} onDone={done} />
      ) : null}
      {open === 'reschedule' ? <RescheduleForm appointmentId={item.id} onDone={done} /> : null}
    </View>
  );
}

function useStaff(item: Appointment) {
  const wanted = item.actions.includes('reassign');
  const { resource } = useResource(`${item.businessSlug}:${String(wanted)}`, async () =>
    wanted
      ? await api.request(
          `/profiles/${encodeURIComponent(item.businessSlug)}/booking`,
          bookingOptionsSchema,
        )
      : null,
  );
  if (resource.status !== 'ready' || !resource.data) return [];
  return resource.data.services.find((service) => service.id === item.serviceId)?.staff ?? [];
}
