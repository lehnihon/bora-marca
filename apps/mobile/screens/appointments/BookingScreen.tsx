import { type BookingOptions, commonStaff, formatCartParam } from '@bora-marca/contracts';
import { useBitField } from '@lehnihon/bit-form/react-native';
import { useState } from 'react';
import { Text } from 'react-native';

import { BackButton } from '../../components/BackBar';
import { Button } from '../../components/Button';
import { Form } from '../../components/form';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { Step } from '../../components/Steps';
import { useResource } from '../../hooks/useResource';
import { loadBookingOptions, recentBookingOptions } from '../../lib/api/booking-options';
import { formatTime } from '../../lib/appointments';
import { FROM_BOOK_TAB } from '../../lib/book-tab';
import { BOOK_TAB_STEPS, previousStep, STEP_TITLES, stepPosition } from '../../lib/booking-flow';
import { dayLabel } from '../../lib/calendar';
import { countLabel, toInput } from '../../lib/cart';
import { routes } from '../../lib/navigation';
import { useRouter } from '../../lib/router';
import { text } from '../../lib/theme';
import { ConfirmStep } from './booking/ConfirmStep';
import { DayStep } from './booking/DayStep';
import { ItemsFooter, ItemsStep } from './booking/ItemsStep';
import { TimeStep } from './booking/TimeStep';
import { type BookingFlow, type BookingPreset, useBookingFlow } from './booking/useBookingFlow';

export type { BookingPreset };

export function BookingScreen({
  slug,
  preset = {},
}: {
  readonly slug: string;
  readonly preset?: BookingPreset;
}) {
  // Já buscado pela lista de quem está livre: abre direto, sem carregamento.
  const [ready] = useState(() => recentBookingOptions(slug));
  if (ready) return <Booking options={ready} preset={preset} />;
  return <Fetched slug={slug} preset={preset} />;
}

function Fetched({ slug, preset }: { readonly slug: string; readonly preset: BookingPreset }) {
  const { resource, reload } = useResource(slug, () => loadBookingOptions(slug));
  if (resource.status === 'ready') return <Booking options={resource.data} preset={preset} />;
  const content = (
    <ResourceView shape="form" resource={resource} loading="Carregando os itens…" onRetry={reload}>
      {() => null}
    </ResourceView>
  );
  // Vindo de Marcar com o horário, o cabeçalho das etapas já fica no lugar enquanto carrega.
  const direct = preset.from === FROM_BOOK_TAB && Boolean(preset.startsAt);
  return (
    <Screen>
      {direct ? (
        <Step current={BOOK_TAB_STEPS} total={BOOK_TAB_STEPS} title={STEP_TITLES.confirm}>
          {content}
        </Step>
      ) : (
        <>
          <BackButton />
          {content}
        </>
      )}
    </Screen>
  );
}

/**
 * Um fluxo só para qualquer item (ADR 0027). Com algo que tem duração vira horário marcado; só com
 * produtos vira pedido que o negócio confirma.
 */
function Booking({
  options,
  preset,
}: {
  readonly options: BookingOptions;
  readonly preset: BookingPreset;
}) {
  const router = useRouter();
  const flow = useBookingFlow(options, preset);

  if (options.items.length === 0) {
    return (
      <Screen>
        <Heading back title={options.businessName} />
        <Text style={text.body}>Este negócio não está aceitando pedidos pela Bora Marca.</Text>
      </Screen>
    );
  }

  return (
    <Screen
      footer={
        flow.step === 'items' ? (
          <ItemsFooter
            options={options}
            lines={flow.lines}
            onNext={() => {
              flow.forgetSlot();
              flow.goTo('day');
            }}
          />
        ) : undefined
      }
    >
      <Heading
        title={options.businessName}
        lead="Valor e pagamento são combinados direto com o negócio."
      />
      <Form
        key={flow.attempt}
        store={flow.store}
        onSubmit={flow.submit}
        submitLabel={flow.timed ? 'Reservar este horário' : 'Fazer pedido'}
        pendingLabel="Enviando…"
        hideSubmit={flow.step !== 'confirm'}
      >
        <Wizard options={options} flow={flow} />
      </Form>
      {flow.step === 'confirm' ? (
        <Button label="Cancelar" variant="secondary" onPress={flow.cancel} />
      ) : null}
      {flow.limitReached ? (
        <Button
          label="Ver meus horários para cancelar um"
          variant="secondary"
          onPress={() => {
            router.push(routes.appointments);
          }}
        />
      ) : null}
    </Screen>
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
      onBack={
        previous && !(direct && step === 'confirm')
          ? () => {
              flow.goTo(previous);
            }
          : flow.leave
      }
    >
      {step === 'items' ? (
        <ItemsStep
          options={options}
          lines={lines}
          quantities={flow.quantities}
          onQuantity={flow.chooseQuantity}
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
