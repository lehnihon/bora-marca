import { whatsappLinkSchema } from '@bora-marca/contracts';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { recordShortcutOpened } from '../../lib/api/events';
import { text, theme } from '../../lib/theme';
import type { PostAcceptContact } from './contact';

/** Atalho de WhatsApp depois do aceite. Abrir não confirma envio nem altera o pedido. */
export function PostAcceptLink({
  contact,
  requestId,
}: {
  readonly contact: PostAcceptContact | null;
  readonly requestId: string;
}) {
  const [failure, setFailure] = useState<string | null>(null);
  if (!contact) return null;

  async function open(current: PostAcceptContact) {
    setFailure(null);
    try {
      const url =
        current.kind === 'customer'
          ? current.url
          : (
              await api.request(
                `/profiles/${encodeURIComponent(current.businessSlug)}/whatsapp`,
                whatsappLinkSchema,
              )
            ).url;
      recordShortcutOpened('service_request', requestId);
      await Linking.openURL(url);
    } catch (error) {
      setFailure(describeApiError(error));
    }
  }

  const name = contact.kind === 'business' ? contact.businessName : contact.customerName;
  return (
    <View style={{ gap: theme.space[2] }}>
      <Text style={text.heading} accessibilityRole="header">
        Combinar o atendimento
      </Text>
      <Text style={text.small}>
        A conversa acontece no WhatsApp, fora da Bora Marca. Abrir o atalho não confirma envio nem
        muda o pedido.
      </Text>
      {failure ? <Notice tone="error" live="assertive" title={failure} /> : null}
      <Button
        label={`Falar com ${name} no WhatsApp`}
        variant="secondary"
        onPress={() => void open(contact)}
      />
    </View>
  );
}
