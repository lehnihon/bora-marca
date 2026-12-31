import { type CreditBalance, creditBalanceSchema } from '@bora-marca/contracts';
import { Text, View } from 'react-native';

import { useResource } from '../hooks/useResource';
import { api } from '../lib/api/client';
import { text, theme } from '../lib/theme';

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' });

/**
 * Barra única do saldo de créditos. O texto diz o mesmo que a barra (X de 5), então o estado não depende de cor, e o
 * leitor de tela recebe um único valor de progresso em vez de blocos soltos.
 */
export function CreditBar({
  credits,
  spending = false,
  featured = false,
  caption = 'pedidos de propostas disponíveis',
}: {
  /** Cartão azul no alto de Propostas e Promoções, com um traço por crédito. */
  readonly featured?: boolean;
  /** O que os créditos pagam, no cartão azul. */
  readonly caption?: string | undefined;
  readonly credits: CreditBalance;
  /** Na revisão de um envio: avisa que ele usa 1 crédito. */
  readonly spending?: boolean;
}) {
  const { balance, limit, nextRechargeAt } = credits;
  const label = `${String(balance)} de ${String(limit)} créditos`;
  const filled = limit > 0 ? Math.min(1, balance / limit) : 0;
  if (featured) {
    return (
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        accessibilityValue={{ min: 0, max: limit, now: balance, text: label }}
        style={{
          gap: theme.space[3],
          padding: theme.space[5],
          borderRadius: theme.radius.lg,
          backgroundColor: theme.color.brandPrimary,
        }}
      >
        <Text style={[text.title, { color: theme.color.inverse }]}>
          {balance} de {limit}
        </Text>
        <Text style={[text.body, { color: theme.color.inverse }]}>{caption}</Text>
        <View
          importantForAccessibility="no-hide-descendants"
          style={{ flexDirection: 'row', gap: theme.space[1] }}
        >
          {Array.from({ length: limit }, (_, index) => (
            <View
              key={index}
              style={{
                flex: 1,
                height: 8,
                borderRadius: 4,
                backgroundColor: index < balance ? theme.color.accent : theme.color.inverse,
                opacity: index < balance ? 1 : 0.25,
              }}
            />
          ))}
        </View>
        <Text style={[text.small, { color: theme.color.inverse }]}>
          {nextRechargeAt
            ? `Próxima recarga do plano em ${day.format(new Date(nextRechargeAt))}.`
            : 'Você ganha créditos ao subir de nível.'}
        </Text>
      </View>
    );
  }
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: limit, now: balance, text: label }}
      style={{
        gap: theme.space[2],
        padding: theme.space[4],
        borderWidth: 1,
        borderColor: theme.color.borderSubtle,
        borderRadius: theme.radius.md,
      }}
    >
      <Text style={text.label}>{label}</Text>
      <View
        importantForAccessibility="no-hide-descendants"
        style={{
          height: 8,
          borderRadius: 4,
          backgroundColor: theme.color.subtle,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: `${String(Math.round(filled * 100))}%`,
            height: 8,
            backgroundColor: theme.color.brandPrimary,
          }}
        />
      </View>
      <Text style={text.small}>
        {balance === 0
          ? 'Sem créditos, não é possível enviar um pedido de propostas nem publicar uma promoção. '
          : spending
            ? 'Esta ação usa 1 crédito, que não volta se ela for cancelada, pausada ou vencer. '
            : 'Cada pedido de propostas ou promoção usa 1 crédito. '}
        {nextRechargeAt
          ? `Próxima recarga do plano em ${day.format(new Date(nextRechargeAt))}.`
          : 'Você ganha créditos ao subir de nível.'}
      </Text>
    </View>
  );
}

/** Carrega o saldo; sem ele a tela segue funcionando, só com um aviso discreto. */
export function CreditStatus({
  spending = false,
  featured = false,
  caption,
}: {
  readonly spending?: boolean;
  readonly featured?: boolean;
  readonly caption?: string;
}) {
  const { resource, reload } = useResource('credits', () =>
    api.request('/me/credits', creditBalanceSchema),
  );
  if (resource.status === 'loading') return null;
  if (resource.status === 'error') {
    return (
      <Text
        style={text.small}
        accessibilityRole="button"
        onPress={reload}
        accessibilityHint="Toque para tentar de novo"
      >
        Não foi possível carregar seus créditos. Toque para tentar de novo.
      </Text>
    );
  }
  return (
    <CreditBar credits={resource.data} spending={spending} featured={featured} caption={caption} />
  );
}

/** Onde o saldo não aparece: só avisa quando não há crédito para enviar. */
export function NoCreditsNotice() {
  const { resource } = useResource('credits', () =>
    api.request('/me/credits', creditBalanceSchema),
  );
  if (resource.status !== 'ready' || resource.data.balance > 0) return null;
  return (
    <Text style={text.body} accessibilityRole="alert">
      Você está sem créditos para pedir propostas. Ganhe mais subindo de nível.
    </Text>
  );
}
