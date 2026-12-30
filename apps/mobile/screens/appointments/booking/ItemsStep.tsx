import { type BookingOptions, commonStaff } from '@bora-marca/contracts';
import { Linking, Text } from 'react-native';

import { Button } from '../../../components/Button';
import { SelectField } from '../../../components/form';
import { Notice } from '../../../components/Notice';
import { type CartLine, needsWhatsapp, type Quantities, whatsappHref } from '../../../lib/cart';
import { text } from '../../../lib/theme';
import { CartBar } from '../../booking/CartBar';
import { ItemList } from '../../booking/ItemList';

type Option = BookingOptions['items'][number];

/** O que marcar e com quem. */
export function ItemsStep({
  options,
  lines,
  quantities,
  onQuantity,
}: {
  readonly options: BookingOptions;
  readonly lines: readonly CartLine<Option>[];
  readonly quantities: Quantities;
  readonly onQuantity: (itemId: string, quantity: number) => void;
}) {
  const team = commonStaff(lines.map((line) => line.item));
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
      {team?.length === 0 ? (
        <Notice
          tone="error"
          live="assertive"
          title="Ninguém faz todos esses itens juntos. Marque em separado."
        />
      ) : null}
      {lines.length > 0 && needsWhatsapp(lines) ? (
        <Text style={text.body}>
          Há item sem preço fixo: esse pedido é combinado direto com o negócio.
        </Text>
      ) : null}
    </>
  );
}

/** Total e próximo passo, presos no rodapé da tela. */
export function ItemsFooter({
  options,
  lines,
  onNext,
}: {
  readonly options: BookingOptions;
  readonly lines: readonly CartLine<Option>[];
  readonly onNext: () => void;
}) {
  const nobody = commonStaff(lines.map((line) => line.item))?.length === 0;
  const whatsappOnly = lines.length > 0 && needsWhatsapp(lines);
  const openWhatsapp = () => {
    if (!options.whatsappUrl) return;
    void Linking.openURL(whatsappHref(options.whatsappUrl, options.businessName, lines));
  };
  return (
    <CartBar lines={lines}>
      {whatsappOnly && options.whatsappUrl ? (
        <Button label="Combinar pelo WhatsApp" compact onPress={openWhatsapp} />
      ) : lines.length > 0 && !nobody && !whatsappOnly ? (
        <Button label="Escolher dia" compact onPress={onNext} />
      ) : null}
    </CartBar>
  );
}
