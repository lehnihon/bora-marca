import { type AccountType, authOptionsSchema } from '@bora-marca/contracts';
import { StyleSheet, Text, View } from 'react-native';

import { useResource } from '../hooks/useResource';
import { api } from '../lib/api/client';
import { authClient } from '../lib/auth/client';
import { text, theme } from '../lib/theme';
import { toast } from '../lib/toast';
import { Button } from './Button';

/**
 * Entrada pelo Google; sem credenciais no servidor, nada aparece. No cadastro, `accountType` é o
 * tipo marcado no formulário.
 */
export function GoogleSignIn({
  accountType,
  nextPath,
  onSignedIn,
}: {
  /** Só no cadastro: devolve o tipo escolhido, ou `undefined` se ainda não houver. */
  readonly accountType?: () => AccountType | undefined;
  readonly nextPath: string;
  readonly onSignedIn: () => void;
}) {
  const options = useResource('auth-options', () =>
    api.request('/auth-options', authOptionsSchema),
  );
  if (options.resource.status !== 'ready' || !options.resource.data.google) return null;

  async function signIn() {
    const chosen = accountType?.();
    if (accountType && !chosen) {
      toast.error('Escolha primeiro como você vai usar o app.');
      return;
    }
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: nextPath,
      ...(chosen ? { requestSignUp: true, additionalData: { accountType: chosen } } : {}),
    });
    const session = await authClient.getSession();
    if (error || !session.data) {
      toast.error(
        accountType
          ? 'Não foi possível entrar com o Google.'
          : 'Não foi possível entrar com o Google. Se ainda não tem conta, use Criar conta.',
      );
      return;
    }
    onSignedIn();
  }

  return (
    <View style={{ gap: theme.space[3] }}>
      <View style={styles.divider} importantForAccessibility="no-hide-descendants">
        <View style={styles.line} />
        <Text style={text.small}>ou</Text>
        <View style={styles.line} />
      </View>
      <Button
        label="Continuar com Google"
        icon="logo-google"
        variant="secondary"
        onPress={signIn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  divider: { flexDirection: 'row', alignItems: 'center', gap: theme.space[3] },
  line: { flex: 1, height: 1, backgroundColor: theme.color.borderSubtle },
});
