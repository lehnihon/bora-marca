import {
  type Quote,
  type RequestAction,
  type ServiceRequest,
  serviceRequestSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { StatusBadge } from '../../components/StatusBadge';
import { Card } from '../../components/Card';
import { DetailRows } from '../../components/Detail';
import { Button } from '../../components/Button';
import { Form, RadioGroupField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { PAYMENT_LABEL } from '../../lib/appointments';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { URGENCY } from './open-request-form';
import { formatAmount, REQUEST_STATUS } from '../../lib/requests';
import { requestTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import { ReviewSection } from '../reviews/ReviewSection';
import { TrackingSection } from '../tracking/TrackingSection';
import { postAcceptContact } from './contact';
import { PostAcceptLink } from './PostAcceptLink';
import { RequestPhotos } from './RequestPhotos';
import { ProviderQuote, RequestActions } from './ProviderPanel';
import { type AcceptFormValues, acceptFormSchema } from './request-forms';
import { toast } from '../../lib/toast';
import { BackButton } from '../../components/BackBar';
import { Section } from '../../components/Section';

const send = (id: string, path: string, body: unknown): Promise<ServiceRequest> =>
  api.request(`/service-requests/${id}/${path}`, serviceRequestSchema, { method: 'POST', body });

export function RequestScreen({ requestId }: { readonly requestId: string }) {
  const { resource, reload } = useResource(requestId, () =>
    api.request(`/service-requests/${encodeURIComponent(requestId)}`, serviceRequestSchema),
  );
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView
        shape="detail"
        resource={resource}
        loading="Carregando o pedido…"
        onRetry={reload}
      >
        {(initial) => <Request initial={initial} />}
      </ResourceView>
    </Screen>
  );
}

function Request({ initial }: { readonly initial: ServiceRequest }) {
  const [item, setItem] = useState(initial);
  const customer = item.role === 'customer';

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading back title={item.categoryName} />
      <StatusBadge tone={requestTone(item.status)} label={REQUEST_STATUS[item.status]} />
      <Card>
        <Text style={text.heading} accessibilityRole="header">
          {customer ? 'Seu pedido' : 'Pedido'}
        </Text>
        <DetailRows
          rows={[
            [
              customer ? 'Negócio' : 'Cliente',
              customer
                ? (item.businessName ?? 'Aguardando sua escolha')
                : [item.customerName, item.customerPhone].filter(Boolean).join(' · '),
            ],
            ['Serviço', item.itemName],
            ['Descrição', item.description],
            ['Urgência', URGENCY[item.urgency]],
            ['Data de preferência', item.preferredDate?.split('-').reverse().join('/') ?? null],
            ['Endereço', [item.address, item.district].filter(Boolean).join(', ') || null],
            ['Destino', item.destination],
            ['Pagamento direto', item.paymentMethod ? PAYMENT_LABEL[item.paymentMethod] : null],
            ['Motivo', item.statusReason],
          ]}
        />
      </Card>
      <RequestPhotos key={`photos:${item.status}`} requestId={item.id} />
      {customer ? null : <ProviderActions item={item} onDone={setItem} />}
      <TrackingSection
        key={`${item.status}:${item.onTheWayAt ?? ''}:${item.arrivedAt ?? ''}`}
        source={`/service-requests/${item.id}`}
        canStart={item.actions.includes('on_the_way')}
        show={item.status === 'accepted' && item.onTheWayAt !== null}
        onStart={(trackingConsentVersion) =>
          void send(item.id, 'transitions', {
            action: 'on_the_way',
            reason: null,
            trackingConsentVersion,
          }).then(setItem, () => undefined)
        }
      />
      {item.quotes.length > 0 ? (
        <Section title="Propostas">
          {item.quotes.map((quote) => (
            <Card key={quote.id}>
              {item.mode === 'open_category' ? (
                <Text style={text.label}>{quote.businessName}</Text>
              ) : null}
              <Text style={text.title}>{formatAmount(quote.amountMinor)}</Text>
              <Text style={text.small}>
                Versão {String(quote.version)}
                {QUOTE_NOTE[quote.status]}
              </Text>
              <Text style={text.body}>{quote.description}</Text>
              {quote.conditions ? (
                <Text style={text.body}>Condições: {quote.conditions}</Text>
              ) : null}
              {quote.travelTerms ? (
                <Text style={text.body}>Deslocamento: {quote.travelTerms}</Text>
              ) : null}
              {quote.status === 'sent' && item.actions.includes('accept') ? (
                <AcceptForm requestId={item.id} quoteId={quote.id} onDone={setItem} />
              ) : null}
            </Card>
          ))}
        </Section>
      ) : null}
      <PostAcceptLink contact={postAcceptContact(item)} requestId={item.id} />
      {customer && item.status === 'completed' ? (
        <ReviewSection sourceType="service_request" sourceId={item.id} />
      ) : null}
      <ProviderQuote item={item} onDone={setItem} />
      <RequestActions key={`actions:${item.status}`} item={item} onDone={setItem} />
    </View>
  );
}

const QUOTE_NOTE: Record<Quote['status'], string> = {
  sent: '',
  accepted: ' · aceito',
  superseded: ' · substituído',
  withdrawn: ' · retirado',
  rejected: ' · não aceito',
  expired: ' · vencido',
};

const PROVIDER_BUTTONS: Partial<Record<RequestAction, string>> = {
  arrive: 'Cheguei',
  start: 'Iniciar serviço',
  complete: 'Concluir serviço',
};

function ProviderActions({
  item,
  onDone,
}: {
  readonly item: ServiceRequest;
  readonly onDone: (request: ServiceRequest) => void;
}) {
  async function run(action: RequestAction) {
    try {
      onDone(await send(item.id, 'transitions', { action, reason: null }));
      toast.success('Situação atualizada');
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }
  return (
    <>
      {item.actions.map((action) =>
        PROVIDER_BUTTONS[action] ? (
          <Button key={action} label={PROVIDER_BUTTONS[action]} onPress={() => run(action)} />
        ) : null,
      )}
    </>
  );
}

interface FormProps {
  readonly requestId: string;
  readonly onDone: (request: ServiceRequest) => void;
}

function AcceptForm({ requestId, quoteId, onDone }: FormProps & { readonly quoteId: string }) {
  const [store] = useState(() =>
    createBitStore<AcceptFormValues>({
      initialValues: { paymentMethod: '' },
      validation: { resolver: zodResolver(acceptFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      onSubmit={async (values) => {
        try {
          onDone(await send(requestId, `quotes/${quoteId}/accept`, values));
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['paymentMethod'] });
        }
      }}
      successMessage="Orçamento aceito"
      submitLabel="Aceitar orçamento"
      pendingLabel="Aceitando…"
    >
      <RadioGroupField
        name="paymentMethod"
        label="Como vai pagar"
        description="O pagamento é feito direto ao profissional, fora da Bora Marca."
        options={Object.entries(PAYMENT_LABEL).map(([value, label]) => ({ value, label }))}
      />
    </Form>
  );
}
