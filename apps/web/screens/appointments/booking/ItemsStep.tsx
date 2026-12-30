'use client';

import { type BookingOptions, commonStaff } from '@bora-marca/contracts';

import { SelectField } from '../../../components/form';
import { type CartLine, needsWhatsapp, type Quantities, whatsappHref } from '../../../lib/cart';
import { CartBar } from '../../booking/CartBar';
import { ItemList } from '../../booking/ItemList';

type Option = BookingOptions['items'][number];

const primary =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-action-primary px-5 font-semibold text-inverse disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** O que marcar e com quem. */
export function ItemsStep({
  options,
  lines,
  quantities,
  onQuantity,
  onNext,
}: {
  readonly options: BookingOptions;
  readonly lines: readonly CartLine<Option>[];
  readonly quantities: Quantities;
  readonly onQuantity: (itemId: string, quantity: number) => void;
  readonly onNext: () => void;
}) {
  const team = commonStaff(lines.map((line) => line.item));
  const nobody = team?.length === 0;
  const whatsappOnly = lines.length > 0 && needsWhatsapp(lines);
  return (
    <>
      <ItemList
        items={options.items.map((item) => ({
          ...item,
          photos: item.photoUrl ? [{ url: item.photoUrl, alt: `Foto de ${item.name}` }] : [],
        }))}
        quantities={quantities}
        onChange={onQuantity}
      />
      {team && team.length > 1 ? (
        <SelectField
          name="staffId"
          label="Profissional"
          options={[
            { value: 'any', label: 'Qualquer um disponível' },
            ...team.map((item) => ({ value: item.id, label: item.name })),
          ]}
        />
      ) : null}
      {nobody ? (
        <p role="alert" className="font-semibold text-error">
          Ninguém faz todos esses itens juntos. Marque em separado.
        </p>
      ) : null}
      {whatsappOnly ? (
        <p className="text-ink">
          Há item sem preço fixo: esse pedido é combinado direto com o negócio.
        </p>
      ) : null}
      <CartBar lines={lines}>
        {whatsappOnly && options.whatsappUrl ? (
          <a
            href={whatsappHref(options.whatsappUrl, options.businessName, lines)}
            target="_blank"
            rel="noreferrer"
            className={`${primary} hover:no-underline`}
          >
            Combinar pelo WhatsApp
          </a>
        ) : (
          <button
            type="button"
            className={primary}
            disabled={lines.length === 0 || nobody || whatsappOnly}
            onClick={onNext}
          >
            Escolher dia
          </button>
        )}
      </CartBar>
    </>
  );
}
