import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Text } from 'react-native';

import { Button } from '../../components/Button';
import { Form, TextField } from '../../components/form';
import { Heading } from '../../components/Heading';
import { Screen } from '../../components/Screen';
import { authClient } from '../../lib/auth/client';
import { mapAuthError } from '../../lib/auth/errors';
import { verificationCallbackUrl } from '../../lib/auth/links';
import { routes } from '../../lib/navigation';
import { text } from '../../lib/theme';
import { signUpFormSchema, type SignUpFormValues } from './schemas';

export function SignUpScreen() {
  const router = useRouter();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<SignUpFormValues>({
      initialValues: { name: '', email: '', password: '' },
      validation: { resolver: zodResolver(signUpFormSchema) },
    }),
  );

  async function submit(values: SignUpFormValues) {
    const email = values.email.trim();
    const { error } = await authClient.signUp.email({
      name: values.name.trim(),
      email,
      password: values.password,
      callbackURL: verificationCallbackUrl(),
    });
    if (error) return mapAuthError(error);
    setSentTo(email);
    return undefined;
  }

  if (sentTo) {
    return (
      <Screen>
        <Heading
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
      <Heading
        title="Criar conta"
        lead="Com uma conta você acompanha pedidos e agendamentos. O essencial é gratuito."
      />
      <Form store={store} onSubmit={submit} submitLabel="Criar conta" pendingLabel="Criando conta…">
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
      </Form>
      <Text
        style={[text.body, { textDecorationLine: 'underline' }]}
        accessibilityRole="link"
        onPress={() => {
          router.push(routes.signIn);
        }}
      >
        Já tem conta? Entrar
      </Text>
    </Screen>
  );
}
