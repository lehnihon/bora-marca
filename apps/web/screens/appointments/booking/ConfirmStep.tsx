'use client';

import type { BookingOptions } from '@bora-marca/contracts';

import { DetailCard } from '../../../components/Detail';
import { RadioGroupField, TextareaField } from '../../../components/form';
import { type CartLine, totalLabel } from '../../../lib/cart';
import { formatPrice } from '../../../lib/price';
import { PAYMENT_LABEL } from '../labels';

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
        <p className="text-ink-secondary">
          O negócio confirma o pedido e você é avisado. Os detalhes vocês combinam pelo WhatsApp.
        </p>
      )}
      <DetailCard title="Pagamento e observações">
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
      </DetailCard>
    </>
  );
}

/** O que será marcado, antes de confirmar. */
function Receipt({ lines }: { readonly lines: readonly CartLine<Option>[] }) {
  const policies = [...new Set(lines.flatMap((line) => line.item.cancellationPolicy ?? []))];
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border-subtle bg-raised p-4">
      <ul className="flex flex-col gap-2">
        {lines.map(({ item, quantity }) => (
          <li key={item.id} className="flex justify-between gap-3">
            <span className="break-words">
              {quantity}x {item.name}
            </span>
            <span className="shrink-0 text-ink-secondary">{formatPrice(item)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-3 border-t border-border-subtle pt-2 font-semibold">
        <span>Total</span>
        <span>{totalLabel(lines)}</span>
      </p>
      {policies.map((policy) => (
        <p key={policy} className="text-sm text-ink-secondary">
          {policy}
        </p>
      ))}
    </div>
  );
}
