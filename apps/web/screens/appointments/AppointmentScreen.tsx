'use client';

import {
  type Appointment,
  type AppointmentAction,
  type BookingOptions,
  commonStaff,
} from '@bora-marca/contracts';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  ActionCommand,
  ActionLink,
  ActionList,
  ActionToggle,
  DetailCard,
  DetailHero,
  DetailRows,
  primaryAction,
} from '../../components/Detail';
import { describeApiError } from '../../lib/api/errors';
import { recordShortcutOpened } from '../../lib/api/events';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { appointmentTone } from '../../lib/status-tones';
import { ReviewSection } from '../reviews/ReviewSection';
import { DisputeForm, ReasonForm, ReassignForm, RescheduleForm, sender } from './ActionForms';
import {
  ConsentSheet,
  NO_SHARE_LABEL,
  SHARE_LABEL,
  TrackingSection,
} from '../tracking/TrackingSection';
import { formatWhen, PAYMENT_LABEL, shareUrl, statusText } from './labels';
import { toast } from '../../lib/toast';
import { ActionButton } from '../../components/ActionButton';

/** Na ordem da lista; a primeira disponível das três do topo fica em destaque. */
const STEPS = [
  ['confirm', 'Confirmar horário'],
  ['start', 'Iniciar atendimento'],
  ['complete', 'Concluir (pagamento recebido)'],
] as const;

const SECTIONS: Partial<Record<AppointmentAction, string>> = {
  reschedule: 'Propor outro horário',
  reassign: 'Trocar profissional',
  dispute: 'Contestar',
  reject: 'Recusar',
  cancel: 'Cancelar',
};
/** Ordem da lista: o que desfaz o horário fica por último. */
const SECTION_ORDER = ['reschedule', 'reassign', 'dispute', 'reject', 'cancel'] as const;

export function AppointmentScreen({
  initial,
  options,
}: {
  readonly initial: Appointment;
  readonly options: BookingOptions | null;
}) {
  const [item, setItem] = useState(initial);
  const [open, setOpen] = useState<AppointmentAction | null>(null);
  const [pending, setPending] = useState(false);
  const [asking, setAsking] = useState(false);
  const router = useRouter();
  const send = sender(item.id);
  const booked = new Set(item.items.map((line) => line.itemId));
  const staff = commonStaff(options?.items.filter((service) => booked.has(service.id)) ?? []) ?? [];
  const provider = item.role === 'provider';
  const other = provider ? (item.customerName ?? 'Cliente') : item.businessName;

  function done(next: Appointment) {
    setItem(next);
    setOpen(null);
    // A lista de onde a pessoa veio precisa mostrar a situação nova.
    router.refresh();
  }

  async function run(path: string, body?: unknown) {
    setPending(true);
    try {
      done(await send(path, body));
      toast.success('Situação atualizada');
    } catch (caught) {
      toast.error(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  const transition = (action: AppointmentAction, trackingConsentVersion?: string) =>
    run('transitions', { action, reason: null, trackingConsentVersion });
  const steps = STEPS.filter(([action]) => item.actions.includes(action));
  const canLeave = item.actions.includes('on_the_way');

  const form = (action: (typeof SECTION_ORDER)[number]) => {
    switch (action) {
      case 'cancel':
      case 'reject':
        return <ReasonForm action={action} send={send} onDone={done} />;
      case 'reschedule':
        return <RescheduleForm send={send} onDone={done} />;
      case 'reassign':
        return <ReassignForm send={send} onDone={done} staff={staff} />;
      case 'dispute':
        return <DisputeForm send={send} onDone={done} />;
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <DetailHero
        back={provider ? `${routes.business}/${item.businessId}/agenda` : routes.appointments}
        name={other}
        imageUrl={provider ? item.customerPhotoUrl : item.businessImageUrl}
        status={statusText(item)}
        tone={item.awaitingUpdate ? 'warning' : appointmentTone(item.status)}
        title={formatWhen(item.startsAt, item.timezone)}
        subtitle={
          <>
            <p className="font-semibold text-ink">{other}</p>
            {provider && item.customerPhone ? <p>{item.customerPhone}</p> : null}
            {item.staffName ? <p>Com {item.staffName}</p> : null}
          </>
        }
      />
      {item.proposal ? (
        <section className="flex flex-col gap-3 rounded-lg border-2 border-brand-primary p-4">
          <p className="text-ink">
            {item.proposal.byMe ? 'Você propôs' : 'Foi proposto'} o horário{' '}
            {formatWhen(item.proposal.startsAt, item.timezone)}. O horário atual continua valendo
            até a resposta.
          </p>
          {item.actions.includes('decide_reschedule') ? (
            <div className="flex flex-col gap-2">
              <ActionButton
                disabled={pending}
                className={primaryAction}
                onClick={() => run('reschedule/decision', { decision: 'accept' })}
              >
                Aceitar novo horário
              </ActionButton>
              <ActionButton
                disabled={pending}
                className="min-h-11 font-semibold text-brand-primary"
                onClick={() => run('reschedule/decision', { decision: 'reject' })}
              >
                Manter o atual
              </ActionButton>
            </div>
          ) : null}
        </section>
      ) : null}
      <TrackingSection
        key={item.status}
        source={`/appointments/${item.id}`}
        canStart={false}
        show={item.status === 'on_the_way'}
        pending={pending}
        onStart={() => undefined}
      />
      <ActionList>
        {steps.map(([action, label], index) => (
          <ActionCommand
            key={action}
            label={label}
            primary={index === 0}
            disabled={pending}
            onClick={() => transition(action)}
          />
        ))}
        {canLeave ? (
          <ActionCommand
            label={SHARE_LABEL}
            disabled={pending}
            onClick={() => {
              setAsking(true);
            }}
          />
        ) : null}
        {canLeave ? (
          <ActionCommand
            label={NO_SHARE_LABEL}
            disabled={pending}
            onClick={() => transition('on_the_way')}
          />
        ) : null}
        {item.actions.includes('no_show') ? (
          <ActionCommand
            label="Registrar ausência"
            disabled={pending}
            onClick={() => transition('no_show')}
          />
        ) : null}
        {item.whatsappUrl ? (
          <ActionLink external href={item.whatsappUrl} label="Conversar no WhatsApp" />
        ) : null}
        {item.status === 'confirmed' && !provider ? (
          <ActionLink
            external
            href={shareUrl(item)}
            label="Compartilhar no WhatsApp"
            onClick={() => {
              recordShortcutOpened('appointment', item.id);
            }}
          />
        ) : null}
        {provider ? null : (
          <ActionLink href={`/profiles/${item.businessSlug}`} label="Ver o perfil" />
        )}
        {SECTION_ORDER.map((action) =>
          item.actions.includes(action) && (action !== 'reassign' || staff.length > 1) ? (
            <ActionToggle
              key={action}
              label={SECTIONS[action] ?? ''}
              danger={action === 'cancel' || action === 'reject'}
              open={open === action}
              onToggle={() => {
                setOpen(open === action ? null : action);
              }}
            >
              {form(action)}
            </ActionToggle>
          ) : null,
        )}
      </ActionList>
      <DetailCard title="O que foi marcado">
        <ul className="flex flex-col gap-2 text-ink">
          {item.items.map((line) => (
            <li key={line.itemId} className="flex justify-between gap-3">
              <span className="break-words">
                {line.quantity}x {line.name}
              </span>
              <span className="shrink-0 text-ink-secondary">{formatPrice(line)}</span>
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-3 border-t border-border-subtle pt-2 font-semibold text-ink">
          <span>Total</span>
          <span>{item.priceType === 'on_request' ? 'a combinar' : formatPrice(item)}</span>
        </p>
        {item.priceNote ? <p className="text-sm text-ink-secondary">{item.priceNote}</p> : null}
      </DetailCard>
      <DetailCard title="Detalhes">
        <DetailRows
          rows={[
            [
              'Duração',
              item.durationMinutes > 0 ? `${String(item.durationMinutes)} minutos` : null,
            ],
            [
              'Pagamento direto',
              item.paymentStatus === 'reported_paid'
                ? `${PAYMENT_LABEL[item.paymentMethod]} · declarado como pago ${item.paymentReportedBy === 'customer' ? 'pelo cliente' : 'por quem atende'} (sem verificação)`
                : PAYMENT_LABEL[item.paymentMethod],
            ],
            ['Endereço', item.address],
            ['Observações', item.notes],
            ['Cancelamento', item.cancellationPolicy],
            ['Motivo', item.statusReason],
          ]}
        />
      </DetailCard>
      {item.status === 'completed' && !provider ? (
        <ReviewSection sourceType="appointment" sourceId={item.id} />
      ) : null}
      <ConsentSheet
        open={asking}
        onOpenChange={setAsking}
        onAccept={(version) => void transition('on_the_way', version)}
      />
    </div>
  );
}
