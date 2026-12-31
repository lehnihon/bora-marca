import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, TextField } from '../../components/form';
import { AuthHero } from '../../components/AuthHero';
import { Button } from '../../components/Button';
import { GoogleSignIn } from '../../components/GoogleSignIn';
import { Notice } from '../../components/Notice';
import { Screen } from '../../components/Screen';
import { authClient } from '../../lib/auth/client';
import { mapAuthError } from '../../lib/auth/errors';
import { routes } from '../../lib/navigation';
import { signInFormSchema, type SignInFormValues } from './schemas';
import { useRouter } from '../../lib/router';
import { FormCard } from '../../components/FormCard';

export type SignInNotice = 'verified' | 'signed_out' | 'expired';

export function SignInScreen({
  nextPath,
  notice,
}: {
  readonly nextPath: string;
  readonly notice?: SignInNotice | undefined;
}) {
  const router = useRouter();
  const session = authClient.useSession();
  const [store] = useState(() =>
    createBitStore<SignInFormValues>({
      initialValues: { email: '', password: '' },
      validation: { resolver: zodResolver(signInFormSchema) },
    }),
  );

  async function submit(values: SignInFormValues) {
    const { error } = await authClient.signIn.email({
      email: values.email.trim(),
      password: values.password,
    });
    if (error) return mapAuthError(error);
    // O Better Auth só atualiza `useSession` em segundo plano após o login; sem esperar, o guard da
    // conta ainda vê a sessão vazia e devolve ao login (visto no smoke Android).
    await session.refetch();
    router.replace(nextPath);
    return undefined;
  }

  return (
    <Screen>
      <AuthHero title="Entrar" lead="Seu bairro tem talento. Bora marcar?" />
      {notice === 'verified' ? (
        <Notice tone="success" live="polite" title="E-mail confirmado">
          Agora é só entrar com sua senha.
        </Notice>
      ) : null}
      {notice === 'signed_out' ? (
        <Notice tone="info" live="polite" title="Você saiu da sua conta" />
      ) : null}
      {notice === 'expired' ? (
        <Notice tone="warning" live="polite" title="Sua sessão terminou">
          Entre novamente para continuar.
        </Notice>
      ) : null}
      <Form store={store} onSubmit={submit} submitLabel="Entrar" pendingLabel="Entrando…">
        <FormCard>
          <TextField
            name="email"
            label="E-mail"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            autoCapitalize="none"
          />
          <TextField
            name="password"
            label="Senha"
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
          />
        </FormCard>
      </Form>
      <GoogleSignIn
        nextPath={nextPath}
        onSignedIn={() => {
          void session.refetch().then(() => {
            router.replace(nextPath);
          });
        }}
      />
      <Button
        label="Ainda não tem conta? Criar conta"
        variant="text"
        onPress={() => {
          router.push(routes.signUp);
        }}
      />
    </Screen>
  );
}
