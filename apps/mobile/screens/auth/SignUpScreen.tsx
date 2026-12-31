import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text } from 'react-native';

import { AuthHero } from '../../components/AuthHero';
import { Button } from '../../components/Button';
import { GoogleSignIn } from '../../components/GoogleSignIn';
import { Form, RadioGroupField, TextField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Screen } from '../../components/Screen';
import { authClient } from '../../lib/auth/client';
import { mapAuthError } from '../../lib/auth/errors';
import { verificationCallbackUrl } from '../../lib/auth/links';
import { routes } from '../../lib/navigation';
import { text } from '../../lib/theme';
import { signUpFormSchema, type SignUpFormValues } from './schemas';
import { useRouter } from '../../lib/router';
import { FormCard } from '../../components/FormCard';

export function SignUpScreen({
  initialType,
}: {
  readonly initialType?: 'professional' | undefined;
}) {
  const router = useRouter();
  const session = authClient.useSession();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<SignUpFormValues>({
      initialValues: {
        accountType: initialType ?? ('' as SignUpFormValues['accountType']),
        name: '',
        email: '',
        password: '',
      },
      validation: { resolver: zodResolver(signUpFormSchema) },
    }),
  );

  async function submit(values: SignUpFormValues) {
    const email = values.email.trim();
    // `accountType` é campo nosso, lido pelo servidor no cadastro (ADR 0026).
    const body = {
      name: values.name.trim(),
      email,
      password: values.password,
      callbackURL: verificationCallbackUrl(),
      accountType: values.accountType,
    };
    const { error } = await authClient.signUp.email(body);
    if (error) return mapAuthError(error);
    setSentTo(email);
    return undefined;
  }

  if (sentTo) {
    return (
      <Screen>
        <Heading
          back
          title="Confirme seu e-mail"
          lead={`Enviamos um link de confirmação para ${sentTo}. Abra o link neste aparelho para voltar ao app e depois entre com sua senha.`}
        />
        <Text style={text.small}>
          Não chegou? Confira a caixa de spam. Ao tentar entrar, enviamos um novo link.
        </Text>
        <Button
          label="Ir para o login"
          onPress={() => {
            router.replace(routes.signIn);
          }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <AuthHero
        title="Criar conta"
        lead="Com uma conta você acompanha pedidos e agendamentos. O essencial é gratuito."
      />
      <Form store={store} onSubmit={submit} submitLabel="Criar conta" pendingLabel="Criando conta…">
        <FormCard title="Tipo de conta">
          <RadioGroupField
            name="accountType"
            label="Como você vai usar"
            description="Não dá para trocar depois. Para os dois, crie duas contas com e-mails diferentes."
            options={[
              { value: 'customer', label: 'Quero contratar' },
              { value: 'professional', label: 'Sou profissional' },
            ]}
          />
        </FormCard>
        <FormCard title="Seus dados">
          <TextField
            name="name"
            label="Nome"
            autoComplete="name"
            textContentType="name"
            description="Como você quer ser chamado."
          />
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
            autoComplete="new-password"
            textContentType="newPassword"
            description="Pelo menos 10 caracteres."
          />
        </FormCard>
      </Form>
      <GoogleSignIn
        accountType={() => {
          // O formulário começa sem tipo marcado, fora do que o schema aceita.
          const chosen: string = store.read.getState().values.accountType;
          return chosen ? (chosen as SignUpFormValues['accountType']) : undefined;
        }}
        nextPath={routes.home}
        onSignedIn={() => {
          void session.refetch().then(() => {
            router.replace(routes.home);
          });
        }}
      />
      <Button
        label="Já tem conta? Entrar"
        variant="text"
        onPress={() => {
          router.push(routes.signIn);
        }}
      />
    </Screen>
  );
}
