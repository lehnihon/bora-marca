import { type ServiceRequest, serviceRequestSchema } from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';

import { Button } from '../../components/Button';
import { Form, TextareaField } from '../../components/form';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import { QuoteForm } from './QuoteForm';
import { toast } from '../../lib/toast';
import { ActionRow } from '../../components/Detail';
import { ListGroup } from '../../components/ListGroup';

const post = (id: string, path: string, body?: unknown): Promise<ServiceRequest> =>
  api.request(`/service-requests/${id}/${path}`, serviceRequestSchema, { method: 'POST', body });

const reasonSchema = z.object({
  reason: z.string().trim().min(3, 'Explique o motivo.').max(300, 'Use até 300 caracteres.'),
});
const disputeSchema = z.object({
  reason: z.string().trim().min(10, 'Conte o que aconteceu.').max(500, 'Use até 500 caracteres.'),
});

const SECTIONS = {
  decline: {
    open: 'Recusar',
    field: 'Motivo da recusa',
    submit: 'Confirmar recusa',
    done: 'Pedido recusado',
  },
  cancel: {
    open: 'Cancelar pedido',
    field: 'Motivo do cancelamento',
    submit: 'Confirmar cancelamento',
    done: 'Pedido cancelado',
  },
  dispute: {
    open: 'Contestar',
    field: 'O que aconteceu',
    submit: 'Enviar contestação',
    done: 'Contestação enviada',
  },
} as const;
type Section = keyof typeof SECTIONS;

interface Props {
  readonly item: ServiceRequest;
  readonly onDone: (request: ServiceRequest) => void;
}

/** Proposta do profissional, quando o servidor permite enviar ou revisar. */
export function ProviderQuote({ item, onDone }: Props) {
  if (!item.actions.includes('quote')) return null;
  const revision = item.quotes.some((quote) => quote.status === 'sent');
  return (
    <View style={{ gap: theme.space[3] }}>
      <Text style={text.heading} accessibilityRole="header">
        {revision ? 'Revisar a proposta' : 'Sua proposta'}
      </Text>
      <QuoteForm
        key={String(item.quotes.length)}
        path={`/service-requests/${item.id}/quotes`}
        revision={revision}
        onDone={onDone}
      />
    </View>
  );
}

/** Retirar proposta, declarar pagamento, recusar, cancelar e contestar: só o que o servidor permite. */
export function RequestActions({ item, onDone }: Props) {
  const [open, setOpen] = useState<Section | null>(null);
  const current = item.quotes.find((quote) => quote.status === 'sent');

  async function run(path: string) {
    try {
      onDone(await post(item.id, path));
      toast.success('Situação atualizada');
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  return (
    <View style={{ gap: theme.space[3] }}>
      {item.actions.includes('report_paid') ? (
        <Button label="Declarar pagamento feito" onPress={() => run('payment-report')} />
      ) : null}
      {(item.actions.includes('withdraw') && current) ||
      (Object.keys(SECTIONS) as Section[]).some((section) => item.actions.includes(section)) ? (
        <ListGroup>
          {item.actions.includes('withdraw') && current ? (
            <ActionRow
              label="Retirar proposta"
              danger
              onPress={() => void run(`quotes/${current.id}/withdraw`)}
            />
          ) : null}
          {(Object.keys(SECTIONS) as Section[]).map((section) =>
            item.actions.includes(section) ? (
              <ActionRow
                key={section}
                label={SECTIONS[section].open}
                open={open === section}
                danger={section !== 'dispute'}
                onPress={() => {
                  setOpen(open === section ? null : section);
                }}
              >
                <ReasonForm
                  section={section}
                  requestId={item.id}
                  onDone={(next) => {
                    setOpen(null);
                    onDone(next);
                  }}
                />
              </ActionRow>
            ) : null,
          )}
        </ListGroup>
      ) : null}
    </View>
  );
}

function ReasonForm({
  section,
  requestId,
  onDone,
}: {
  readonly section: Section;
  readonly requestId: string;
  readonly onDone: (request: ServiceRequest) => void;
}) {
  const [store] = useState(() =>
    createBitStore<{ reason: string }>({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(section === 'dispute' ? disputeSchema : reasonSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={async ({ reason }) => {
        try {
          onDone(
            await (section === 'dispute'
              ? post(requestId, 'dispute', { reason })
              : post(requestId, 'transitions', { action: section, reason })),
          );
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['reason'] });
        }
      }}
      successMessage={SECTIONS[section].done}
      submitLabel={SECTIONS[section].submit}
      danger={section !== 'dispute'}
      pendingLabel="Enviando…"
    >
      <TextareaField
        name="reason"
        label={SECTIONS[section].field}
        description="A outra parte vê este texto."
      />
    </Form>
  );
}
