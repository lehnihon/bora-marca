'use client';

import type { Appointment, AppointmentAction, BookingOptions } from '@bora-marca/contracts';
import Link from 'next/link';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { describeApiError } from '../../lib/api/errors';
import { recordShortcutOpened } from '../../lib/api/events';
import { routes } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { ReviewSection } from '../reviews/ReviewSection';
import { DisputeForm, ReasonForm, ReassignForm, RescheduleForm, sender } from './ActionForms';
import { TrackingSection } from '../tracking/TrackingSection';
import { formatWhen, PAYMENT_LABEL, shareUrl, statusText } from './labels';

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

const primary =
  'inline-flex min-h-11 w-fit items-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60';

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
  const [error, setError] = useState<string | null>(null);
  const send = sender(item.id);
  const staff = options?.services.find((service) => service.id === item.serviceId)?.staff ?? [];

  function done(next: Appointment) {
    setItem(next);
    setOpen(null);
    setError(null);
  }

  async function run(path: string, body?: unknown) {
    setPending(true);
    setError(null);
    try {
      done(await send(path, body));
    } catch (caught) {
      setError(describeApiError(caught));
    } finally {
      setPending(false);
    }
  }

  const act = (action: AppointmentAction) =>
    action === 'report_paid' ? run('payment-report') : run('transitions', { action, reason: null });

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title={item.serviceName} lead={formatWhen(item.startsAt, item.timezone)} />
      <p role="status" className="font-semibold text-ink">
        {statusText(item)}
      </p>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      <dl className="flex flex-col gap-2 text-ink">
        <Row term={item.role === 'provider' ? 'Cliente' : 'Negócio'}>
          {item.role === 'provider'
            ? [item.customerName, item.customerPhone].filter(Boolean).join(' · ')
            : item.businessName}
        </Row>
        {item.staffName ? <Row term="Profissional">{item.staffName}</Row> : null}
        <Row term="Duração">{item.durationMinutes} minutos</Row>
        <Row term="Valor de referência">
          {formatPrice(item)}
          {item.priceNote ? ` (${item.priceNote})` : ''}
        </Row>
        <Row term="Pagamento direto">
          {PAYMENT_LABEL[item.paymentMethod]}
          {item.paymentStatus === 'reported_paid'
            ? ` · declarado como pago ${item.paymentReportedBy === 'customer' ? 'pelo cliente' : 'por quem atende'} (sem verificação)`
            : ''}
        </Row>
        {item.address ? <Row term="Endereço">{item.address}</Row> : null}
        {item.notes ? <Row term="Observações">{item.notes}</Row> : null}
        {item.cancellationPolicy ? <Row term="Cancelamento">{item.cancellationPolicy}</Row> : null}
        {item.statusReason ? <Row term="Motivo">{item.statusReason}</Row> : null}
      </dl>
      {item.status === 'completed' && item.role === 'customer' ? (
        <ReviewSection sourceType="appointment" sourceId={item.id} />
      ) : null}
      {item.status === 'confirmed' && item.role === 'customer' ? (
        <a
          href={shareUrl(item)}
          onClick={() => {
            recordShortcutOpened('appointment', item.id);
          }}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 w-fit items-center text-brand-primary underline"
        >
          Compartilhar no WhatsApp
        </a>
      ) : null}
      {item.proposal ? (
        <section className="flex flex-col gap-3 rounded-md border border-border-subtle p-4">
          <p className="text-ink">
            {item.proposal.byMe ? 'Você propôs' : 'Foi proposto'} o horário{' '}
            {formatWhen(item.proposal.startsAt, item.timezone)}. O horário atual continua valendo
            até a resposta.
          </p>
          {item.actions.includes('decide_reschedule') ? (
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                disabled={pending}
                className={primary}
                onClick={() => void run('reschedule/decision', { decision: 'accept' })}
              >
                Aceitar novo horário
              </button>
              <button
                type="button"
                disabled={pending}
                className="min-h-11 font-semibold text-brand-primary underline"
                onClick={() => void run('reschedule/decision', { decision: 'reject' })}
              >
                Manter o atual
              </button>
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
      <div className="flex flex-wrap gap-3">
        {item.actions.map((action) =>
          action !== 'on_the_way' && BUTTONS[action] ? (
            <button
              key={action}
              type="button"
              disabled={pending}
              className={primary}
              onClick={() => void act(action)}
            >
              {BUTTONS[action]}
            </button>
          ) : null,
        )}
      </div>
      <div className="flex flex-wrap gap-4">
        {item.actions.map((action) =>
          SECTIONS[action] && (action !== 'reassign' || staff.length > 1) ? (
            <button
              key={action}
              type="button"
              aria-expanded={open === action}
              className="min-h-11 font-semibold text-brand-primary underline"
              onClick={() => {
                setOpen(open === action ? null : action);
              }}
            >
              {SECTIONS[action]}
            </button>
          ) : null,
        )}
      </div>
      {open === 'cancel' || open === 'reject' ? (
        <ReasonForm key={open} action={open} send={send} onDone={done} />
      ) : null}
      {open === 'reschedule' ? <RescheduleForm send={send} onDone={done} /> : null}
      {open === 'reassign' ? <ReassignForm send={send} onDone={done} staff={staff} /> : null}
      {open === 'dispute' ? <DisputeForm send={send} onDone={done} /> : null}
      <Link
        href={
          item.role === 'provider'
            ? `${routes.business}/${item.businessId}/agenda`
            : routes.appointments
        }
        className="inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary underline"
      >
        {item.role === 'provider' ? 'Voltar à agenda' : 'Ver meus horários'}
      </Link>
    </div>
  );
}

function Row({ term, children }: { readonly term: string; readonly children: React.ReactNode }) {
  return (
    <div className="flex flex-col">
      <dt className="text-sm text-ink-secondary">{term}</dt>
      <dd className="break-words">{children}</dd>
    </div>
  );
}
