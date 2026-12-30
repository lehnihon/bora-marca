'use client';

import {
  type Appointment,
  type AppointmentAction,
  type BookingOptions,
  commonStaff,
} from '@bora-marca/contracts';
import Link from 'next/link';
import { useState } from 'react';

import {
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
import { TrackingSection } from '../tracking/TrackingSection';
import { formatWhen, PAYMENT_LABEL, shareUrl, statusText } from './labels';
import { toast } from '../../lib/toast';
import { ActionButton } from '../../components/ActionButton';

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
  const send = sender(item.id);
  const booked = new Set(item.items.map((line) => line.itemId));
  const staff = commonStaff(options?.items.filter((service) => booked.has(service.id)) ?? []) ?? [];
  const provider = item.role === 'provider';
  const other = provider ? (item.customerName ?? 'Cliente') : item.businessName;

  function done(next: Appointment) {
    setItem(next);
    setOpen(null);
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

  const act = (action: AppointmentAction) =>
    action === 'report_paid' ? run('payment-report') : run('transitions', { action, reason: null });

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
        back={routes.appointments}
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
        canStart={item.actions.includes('on_the_way')}
        show={item.status === 'on_the_way'}
        pending={pending}
        onStart={(trackingConsentVersion) =>
          void run('transitions', { action: 'on_the_way', reason: null, trackingConsentVersion })
        }
      />
      {item.actions.map((action) =>
        action !== 'on_the_way' && BUTTONS[action] ? (
          <ActionButton
            key={action}
            disabled={pending}
            className={primaryAction}
            onClick={() => act(action)}
          >
            {BUTTONS[action]}
          </ActionButton>
        ) : null,
      )}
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
      <ActionList>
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
      <Link
        href={provider ? `${routes.business}/${item.businessId}/agenda` : routes.appointments}
        className="inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary"
      >
        {provider ? 'Voltar à agenda' : 'Ver meus horários'}
      </Link>
    </div>
  );
}
