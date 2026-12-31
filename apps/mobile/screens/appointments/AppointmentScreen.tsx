import {
  type Appointment,
  type AppointmentAction,
  appointmentSchema,
  bookingOptionsSchema,
  commonStaff,
} from '@bora-marca/contracts';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { StatusBadge } from '../../components/StatusBadge';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { BackButton } from '../../components/BackBar';
import { ActionRow, DetailHero, DetailRows, ItemLine, TotalLine } from '../../components/Detail';
import { ListGroup } from '../../components/ListGroup';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Section } from '../../components/Section';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { recordShortcutOpened } from '../../lib/api/events';
import { formatWhen, PAYMENT_LABEL, shareUrl, statusText } from '../../lib/appointments';
import { formatPrice } from '../../lib/price';
import { useRouter } from '../../lib/router';
import { appointmentTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import { ReviewSection } from '../reviews/ReviewSection';
import {
  ConsentSheet,
  NO_SHARE_LABEL,
  SHARE_LABEL,
  TrackingSection,
} from '../tracking/TrackingSection';
import { ReasonForm, ReassignForm, RescheduleForm, send } from './ActionForms';
import { toast } from '../../lib/toast';

/** Na ordem da lista; a primeira disponível das três do topo fica em destaque. */
const STEPS = [
  ['confirm', 'Confirmar horário'],
  ['start', 'Iniciar atendimento'],
  ['complete', 'Concluir (pagamento recebido)'],
] as const;

const SECTIONS: Partial<Record<AppointmentAction, string>> = {
  reschedule: 'Propor outro horário',
  reassign: 'Trocar profissional',
  reject: 'Recusar',
  dispute: 'Contestar',
  cancel: 'Cancelar',
};
/** Ordem da lista: o que desfaz o horário fica por último. */
const SECTION_ORDER = ['reschedule', 'reassign', 'dispute', 'reject', 'cancel'] as const;

export function AppointmentScreen({ appointmentId }: { readonly appointmentId: string }) {
  const { resource, reload } = useResource(appointmentId, () =>
    api.request(`/appointments/${encodeURIComponent(appointmentId)}`, appointmentSchema),
  );
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView
        shape="detail"
        resource={resource}
        loading="Carregando o horário…"
        onRetry={reload}
      >
        {(appointment) => <Details key={appointment.id} initial={appointment} />}
      </ResourceView>
    </Screen>
  );
}

function Details({ initial }: { readonly initial: Appointment }) {
  const router = useRouter();
  const [item, setItem] = useState(initial);
  const [open, setOpen] = useState<AppointmentAction | null>(null);
  const [pending, setPending] = useState(false);
  const [asking, setAsking] = useState(false);
  // A lista de quem atende o serviço só interessa a quem pode trocar o profissional.
  const staff = useStaff(item);

  function done(next: Appointment) {
    setItem(next);
    setOpen(null);
  }

  async function run(path: string, body?: unknown) {
    if (pending) return;
    setPending(true);
    try {
      done(await send(item.id, path, body));
      toast.success('Situação atualizada');
    } catch (caught) {
      toast.error(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  const provider = item.role === 'provider';
  const other = provider ? (item.customerName ?? 'Cliente') : item.businessName;
  const sections = SECTION_ORDER.filter(
    (action) => item.actions.includes(action) && (action !== 'reassign' || staff.length > 1),
  );
  const transition = (action: AppointmentAction, trackingConsentVersion?: string) =>
    void run('transitions', { action, reason: null, trackingConsentVersion });
  const steps = STEPS.filter(([action]) => item.actions.includes(action));
  const canLeave = item.actions.includes('on_the_way');
  const canMiss = item.actions.includes('no_show');
  const hasRows =
    !provider || sections.length + steps.length > 0 || canLeave || canMiss || item.whatsappUrl;
  const form = (action: (typeof SECTION_ORDER)[number]) => {
    switch (action) {
      case 'cancel':
      case 'reject':
      case 'dispute':
        return <ReasonForm key={action} action={action} appointmentId={item.id} onDone={done} />;
      case 'reassign':
        return <ReassignForm appointmentId={item.id} staff={staff} onDone={done} />;
      case 'reschedule':
        return <RescheduleForm appointmentId={item.id} onDone={done} />;
    }
  };

  return (
    <View style={{ gap: theme.space[5] }}>
      <DetailHero
        name={other}
        imageUrl={provider ? item.customerPhotoUrl : item.businessImageUrl}
        status={
          <StatusBadge
            tone={item.awaitingUpdate ? 'warning' : appointmentTone(item.status)}
            label={statusText(item)}
          />
        }
        title={formatWhen(item.startsAt, item.timezone)}
      >
        <Text style={text.label}>{other}</Text>
        {provider && item.customerPhone ? (
          <Text style={text.body}>{item.customerPhone}</Text>
        ) : null}
        {item.staffName ? <Text style={text.body}>Com {item.staffName}</Text> : null}
      </DetailHero>
      {item.proposal ? (
        <Card>
          <Text style={text.body}>
            {item.proposal.byMe ? 'Você propôs' : 'Foi proposto'} o horário{' '}
            {formatWhen(item.proposal.startsAt, item.timezone)}. O horário atual continua valendo
            até a resposta.
          </Text>
          {item.actions.includes('decide_reschedule') ? (
            <>
              <Button
                label="Aceitar novo horário"
                onPress={() => run('reschedule/decision', { decision: 'accept' })}
              />
              <Button
                label="Manter o atual"
                variant="text"
                onPress={() => run('reschedule/decision', { decision: 'reject' })}
              />
            </>
          ) : null}
        </Card>
      ) : null}
      <TrackingSection
        key={item.status}
        source={`/appointments/${item.id}`}
        canStart={false}
        show={item.status === 'on_the_way'}
        onStart={() => undefined}
      />
      {hasRows ? (
        <ListGroup>
          {steps.map(([action, label], index) => (
            <ActionRow
              key={action}
              label={label}
              primary={index === 0}
              onPress={() => {
                transition(action);
              }}
            />
          ))}
          {canLeave ? (
            <ActionRow
              label={SHARE_LABEL}
              onPress={() => {
                setAsking(true);
              }}
            />
          ) : null}
          {canLeave ? (
            <ActionRow
              label={NO_SHARE_LABEL}
              onPress={() => {
                transition('on_the_way');
              }}
            />
          ) : null}
          {canMiss ? (
            <ActionRow
              label="Registrar ausência"
              onPress={() => {
                transition('no_show');
              }}
            />
          ) : null}
          {item.whatsappUrl ? (
            <ActionRow
              label="Conversar no WhatsApp"
              onPress={() => {
                void Linking.openURL(item.whatsappUrl ?? '');
              }}
            />
          ) : null}
          {item.status === 'confirmed' && !provider ? (
            <ActionRow
              label="Compartilhar no WhatsApp"
              onPress={() => {
                recordShortcutOpened('appointment', item.id);
                void Linking.openURL(shareUrl(item));
              }}
            />
          ) : null}
          {provider ? null : (
            <ActionRow
              label="Ver o perfil"
              onPress={() => {
                router.push({ pathname: '/profiles/[slug]', params: { slug: item.businessSlug } });
              }}
            />
          )}
          {sections.map((action) => (
            <ActionRow
              key={action}
              label={SECTIONS[action] ?? ''}
              danger={action === 'cancel' || action === 'reject'}
              open={open === action}
              onPress={() => {
                setOpen(open === action ? null : action);
              }}
            >
              {form(action)}
            </ActionRow>
          ))}
        </ListGroup>
      ) : null}
      <Section title="O que foi marcado">
        <Card>
          {item.items.map((line) => (
            <ItemLine
              key={line.itemId}
              label={`${String(line.quantity)}x ${line.name}`}
              price={formatPrice(line)}
            />
          ))}
          <TotalLine value={item.priceType === 'on_request' ? 'a combinar' : formatPrice(item)} />
          {item.priceNote ? <Text style={text.small}>{item.priceNote}</Text> : null}
        </Card>
      </Section>
      <Section title="Detalhes">
        <Card>
          <DetailRows
            rows={[
              [
                'Duração',
                item.durationMinutes > 0 ? `${String(item.durationMinutes)} minutos` : null,
              ],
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
            ]}
          />
        </Card>
      </Section>
      {item.status === 'completed' && !provider ? (
        <ReviewSection sourceType="appointment" sourceId={item.id} />
      ) : null}
      {asking ? (
        <ConsentSheet
          onAccept={(version) => {
            transition('on_the_way', version);
          }}
          onClose={() => {
            setAsking(false);
          }}
        />
      ) : null}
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
  const booked = new Set(item.items.map((line) => line.itemId));
  return commonStaff(resource.data.items.filter((service) => booked.has(service.id))) ?? [];
}
