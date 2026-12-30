import type { BookingOptions } from '@bora-marca/contracts';
import { Text, View } from 'react-native';

import { Card } from '../../../components/Card';
import { RadioGroupField, TextareaField } from '../../../components/form';
import { FormCard } from '../../../components/FormCard';
import { PAYMENT_LABEL } from '../../../lib/appointments';
import { type CartLine, totalLabel } from '../../../lib/cart';
import { formatPrice } from '../../../lib/price';
import { text, theme } from '../../../lib/theme';

type Option = BookingOptions['items'][number];

export function ConfirmStep({
  lines,
  timed,
}: {
  readonly lines: readonly CartLine<Option>[];
  readonly timed: boolean;
}) {
  return (
    <>
      <Receipt lines={lines} />
      {timed ? null : (
        <Text style={text.small}>
          O negócio confirma o pedido e você é avisado. Os detalhes vocês combinam pelo WhatsApp.
        </Text>
      )}
      <FormCard title="Pagamento e observações">
        <RadioGroupField
          name="paymentMethod"
          label="Como vai pagar"
          description="O pagamento é feito direto ao negócio, fora da Bora Marca."
          options={Object.entries(PAYMENT_LABEL).map(([value, label]) => ({ value, label }))}
        />
        <TextareaField
          name="notes"
          label="Observações"
          optional
          description={
            lines.some((line) => line.item.fulfillment === 'at_customer')
              ? 'Informe o endereço do atendimento. Só o negócio vê.'
              : 'Algo que o negócio precisa saber. Não informe dados de saúde.'
          }
        />
      </FormCard>
    </>
  );
}

/** O que será marcado, antes de confirmar. */
function Receipt({ lines }: { readonly lines: readonly CartLine<Option>[] }) {
  const policies = [...new Set(lines.flatMap((line) => line.item.cancellationPolicy ?? []))];
  return (
    <Card>
      <View style={{ gap: theme.space[2] }}>
        {lines.map(({ item, quantity }) => (
          <Text key={item.id} style={text.body}>
            {quantity}x {item.name} · {formatPrice(item)}
          </Text>
        ))}
        <Text style={text.label}>Total: {totalLabel(lines)}</Text>
        {policies.map((policy) => (
          <Text key={policy} style={text.small}>
            {policy}
          </Text>
        ))}
      </View>
    </Card>
  );
}
