import type { BookingSettings } from '@bora-marca/contracts';
import { View } from 'react-native';

import { Button } from '../../components/Button';
import { Notice } from '../../components/Notice';
import { useRouter } from '../../lib/router';
import { theme } from '../../lib/theme';

const STEPS = {
  item: { label: 'Publicar um item para marcar ou pedir', pathname: '/items/[businessId]' },
  hours: { label: 'Salvar os horários', pathname: '/hours/[businessId]' },
  tool: { label: 'Ligar “Marcar horário”', pathname: '/business-tools/[businessId]' },
} as const;

/** O que falta para o cliente conseguir marcar; some quando está tudo pronto. */
export function BookingReadiness({
  businessId,
  missing,
}: {
  readonly businessId: string;
  readonly missing: BookingSettings['missing'];
}) {
  const router = useRouter();
  if (missing.length === 0) return null;
  return (
    <View style={{ gap: theme.space[1] }}>
      <Notice tone="warning" title="Para receber marcações falta:" />
      {missing.map((key) => (
        <Button
          key={key}
          label={STEPS[key].label}
          variant="text"
          onPress={() => {
            router.push({ pathname: STEPS[key].pathname, params: { businessId } });
          }}
        />
      ))}
    </View>
  );
}
