'use client';

import { type BookingOptions, commonStaff, formatCartParam } from '@bora-marca/contracts';
import { useBitField } from '@lehnihon/bit-form/react';
import Link from 'next/link';

import { BackButton } from '../../components/BackButton';
import { Form } from '../../components/form';
import { PageHeading } from '../../components/PageHeading';
import { Step } from '../../components/Step';
import { stepBackClass } from '../../components/step-back-class';
import { previousStep, STEP_TITLES, stepPosition } from '../../lib/booking-flow';
import { dayLabel } from '../../lib/calendar';
import { countLabel, toInput } from '../../lib/cart';
import { routes } from '../../lib/navigation';
import { ConfirmStep } from './booking/ConfirmStep';
import { DayStep } from './booking/DayStep';
import { ItemsStep } from './booking/ItemsStep';
import { TimeStep } from './booking/TimeStep';
import { type BookingFlow, type BookingPreset, useBookingFlow } from './booking/useBookingFlow';
import { formatTime } from './labels';

export type { BookingPreset };

const secondary =
  'inline-flex min-h-12 w-full items-center justify-center rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:w-auto';
const textLink =
  'inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/**
 * Um fluxo só para qualquer item (ADR 0027). Com algo que tem duração vira horário marcado; só com
 * produtos vira pedido que o negócio confirma.
 */
export function BookingScreen({
  options,
  preset = {},
}: {
  readonly options: BookingOptions;
  readonly preset?: BookingPreset;
}) {
  const flow = useBookingFlow(options, preset);

  if (options.items.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeading title={options.businessName} back={`/profiles/${options.businessSlug}`} />
        <p className="text-ink">Este negócio não está aceitando pedidos pela Bora Marca.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title={options.businessName}
        lead="Valor e pagamento são combinados direto com o negócio."
      />
      <Form
        key={flow.attempt}
        store={flow.store}
        onSubmit={flow.submit}
        submitLabel={flow.timed ? 'Reservar este horário' : 'Fazer pedido'}
        pendingLabel="Enviando…"
        noSubmit={flow.step !== 'confirm'}
        footer={
          flow.step === 'confirm' ? (
            <>
              <button
                type="button"
                onClick={() => {
                  void flow.cancel();
                }}
                className={secondary}
              >
                Cancelar
              </button>
              {flow.limitReached ? (
                <Link href={routes.appointments} className={textLink}>
                  Ver meus horários para cancelar um
                </Link>
              ) : null}
            </>
          ) : null
        }
      >
        <Wizard options={options} flow={flow} />
      </Form>
    </div>
  );
}

/** Só a etapa atual aparece; os valores das outras continuam no formulário. */
function Wizard({
  options,
  flow,
}: {
  readonly options: BookingOptions;
  readonly flow: BookingFlow;
}) {
  const staffId = String(useBitField('staffId').value);
  const date = String(useBitField('date').value);
  const startsAt = String(useBitField('startsAt').value);
  const { step, lines, direct } = flow;
  const team = commonStaff(lines.map((line) => line.item));
  const staff = staffId === 'any' ? '' : `&staffId=${encodeURIComponent(staffId)}`;
  const query = `items=${encodeURIComponent(formatCartParam(toInput(lines)))}${staff}`;
  const base = `/profiles/${options.businessSlug}/booking`;
  const previous = previousStep(step);

  const summary = [
    step === 'items' ? null : countLabel(lines),
    step === 'items' ? null : team?.find((item) => item.id === staffId)?.name,
    step === 'time' || step === 'confirm' ? dayLabel(date) : null,
    step === 'confirm' && startsAt ? formatTime(startsAt, options.timezone) : null,
  ].filter((item): item is string => Boolean(item));

  return (
    <Step
      {...stepPosition(step, direct)}
      arriving={direct}
      title={STEP_TITLES[step]}
      summary={summary}
      back={
        previous && !(direct && step === 'confirm') ? (
          <button
            type="button"
            className={stepBackClass}
            aria-label="Etapa anterior"
            onClick={() => {
              flow.goBack(previous);
            }}
          >
            ‹
          </button>
        ) : (
          // De onde se veio (Marcar, Início, busca, perfil); link direto cai na reserva.
          <BackButton fallback={direct ? routes.book : `/profiles/${options.businessSlug}`} />
        )
      }
    >
      {step === 'items' ? (
        <ItemsStep
          options={options}
          lines={lines}
          quantities={flow.quantities}
          onQuantity={flow.chooseQuantity}
          onNext={() => {
            flow.forgetSlot();
            flow.goTo('day');
          }}
        />
      ) : step === 'day' ? (
        <DayStep
          base={base}
          query={query}
          today={flow.today}
          onPicked={() => {
            flow.forgetSlot();
            flow.goTo('time');
          }}
        />
      ) : step === 'time' ? (
        <TimeStep
          path={`${base}/slots?${query}&date=${date}`}
          timezone={options.timezone}
          value={startsAt}
          notice={flow.notice}
          onPick={flow.pickSlot}
        />
      ) : (
        <ConfirmStep lines={lines} timed={flow.timed} />
      )}
    </Step>
  );
}
