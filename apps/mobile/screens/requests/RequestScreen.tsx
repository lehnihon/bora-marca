import {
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
import { Button } from '../../components/Button';
import { Form, RadioGroupField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { PAYMENT_LABEL } from '../../lib/appointments';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { formatAmount, REQUEST_STATUS } from '../../lib/requests';
import { requestTone } from '../../lib/status-tones';
import { text, theme } from '../../lib/theme';
import { ReviewSection } from '../reviews/ReviewSection';
import { TrackingSection } from '../tracking/TrackingSection';
import { postAcceptContact } from './contact';
import { InviteWaveNotice } from './InviteWaveNotice';
import { PostAcceptLink } from './PostAcceptLink';
import { RequestPhotos } from './RequestPhotos';
import { ProviderQuote, RequestActions } from './ProviderPanel';
import { type AcceptFormValues, acceptFormSchema } from './request-forms';

const send = (id: string, path: string, body: unknown): Promise<ServiceRequest> =>
  api.request(`/service-requests/${id}/${path}`, serviceRequestSchema, { method: 'POST', body });

export function RequestScreen({ requestId }: { readonly requestId: string }) {
  const { resource, reload } = useResource(requestId, () =>
    api.request(`/service-requests/${encodeURIComponent(requestId)}`, serviceRequestSchema),
  );
  return (
    <Screen>
      <ResourceView resource={resource} loading="Carregando o pedido…" onRetry={reload}>
        {(initial) => <Request initial={initial} />}
      </ResourceView>
    </Screen>
  );
}

function Request({ initial }: { readonly initial: ServiceRequest }) {
  const [item, setItem] = useState(initial);
  const sent = item.quotes.filter((quote) => quote.status === 'sent');
  const customer = item.role === 'customer';
  const accepted = customer ? item.quotes.find((quote) => quote.status === 'accepted') : undefined;

  return (
    <View style={{ gap: theme.space[5] }}>
      <Heading title={item.categoryName} />
      <StatusBadge tone={requestTone(item.status)} label={REQUEST_STATUS[item.status]} />
      {customer ? <InviteWaveNotice wave={item.inviteWave} timezone={item.timezone} /> : null}
      <Card>
        <Text style={text.body}>{item.description}</Text>
        {customer ? null : (
          <Text style={text.body}>
            {[item.customerName, item.customerPhone, item.district].filter(Boolean).join(' · ')}
            {item.address ? ` · ${item.address}` : ''}
          </Text>
        )}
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
      {accepted ? (
        <Card>
          <Text style={text.heading} accessibilityRole="header">
            {accepted.businessName}: {formatAmount(accepted.amountMinor)}
          </Text>
          <Text style={text.body}>{accepted.description}</Text>
        </Card>
      ) : null}
      <PostAcceptLink contact={postAcceptContact(item)} requestId={item.id} />
      {customer && item.status === 'completed' ? (
        <ReviewSection sourceType="service_request" sourceId={item.id} />
      ) : null}
      {item.actions.includes('accept')
        ? sent.map((quote) => (
            <Card key={quote.id}>
              <Text style={text.heading} accessibilityRole="header">
                {quote.businessName}: {formatAmount(quote.amountMinor)}
              </Text>
              <Text style={text.body}>{quote.description}</Text>
              <AcceptForm requestId={item.id} quoteId={quote.id} onDone={setItem} />
            </Card>
          ))
        : null}
      <ProviderQuote item={item} onDone={setItem} />
      <RequestActions key={`actions:${item.status}`} item={item} onDone={setItem} />
    </View>
  );
}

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
  const [error, setError] = useState<string | null>(null);
  async function run(action: RequestAction) {
    setError(null);
    try {
      onDone(await send(item.id, 'transitions', { action, reason: null }));
    } catch (caught) {
      setError(describeApiError(caught));
    }
  }
  return (
    <>
      {error ? <Notice tone="error" live="assertive" title={error} /> : null}
      {item.actions.map((action) =>
        PROVIDER_BUTTONS[action] ? (
          <Button key={action} label={PROVIDER_BUTTONS[action]} onPress={() => void run(action)} />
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
