'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { Form, RadioGroupField, TextField } from '../../components/form';
import { GoogleSignIn } from '../../components/GoogleSignIn';
import { authClient } from '../../lib/auth/client';
import { mapAuthError } from '../../lib/auth/errors';
import { routes } from '../../lib/navigation';
import { AuthLayout } from './AuthLayout';
import { signUpFormSchema, type SignUpFormValues } from './schemas';
import { DetailCard } from '../../components/Detail';

export function SignUpScreen({
  initialType,
  google = false,
}: {
  readonly initialType?: 'professional' | undefined;
  readonly google?: boolean;
}) {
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
      // A API envia o link de confirmação; após confirmar, a pessoa volta para o login.
      callbackURL: `${window.location.origin}${routes.signIn}?verified=1`,
      accountType: values.accountType,
    };
    const { error } = await authClient.signUp.email(body);
    if (error) return mapAuthError(error);
    setSentTo(email);
    return undefined;
  }

  if (sentTo) return <CheckEmail email={sentTo} />;

  return (
    <AuthLayout
      title="Criar conta"
      lead="Com uma conta você acompanha pedidos e agendamentos. O essencial é gratuito."
    >
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="auth-title"
        submitLabel="Criar conta"
        pendingLabel="Criando conta…"
      >
        <DetailCard title="Tipo de conta">
          <RadioGroupField
            name="accountType"
            label="Como você vai usar"
            description="Não dá para trocar depois. Para os dois, crie duas contas com e-mails diferentes."
            options={[
              { value: 'customer', label: 'Quero contratar' },
              { value: 'professional', label: 'Sou profissional' },
            ]}
          />
        </DetailCard>
        <DetailCard title="Seus dados">
          <TextField
            name="name"
            label="Nome"
            autoComplete="name"
            description="Como você quer ser chamado."
          />
          <TextField
            name="email"
            label="E-mail"
            type="email"
            autoComplete="email"
            inputMode="email"
          />
          <TextField
            name="password"
            label="Senha"
            type="password"
            autoComplete="new-password"
            description="Pelo menos 10 caracteres."
          />
        </DetailCard>
      </Form>
      {google ? (
        <GoogleSignIn
          accountType={() => {
            // O formulário começa sem tipo marcado, fora do que o schema aceita.
            const chosen: string = store.read.getState().values.accountType;
            return chosen ? (chosen as SignUpFormValues['accountType']) : undefined;
          }}
          nextPath="/"
        />
      ) : null}
      <p className="text-ink-secondary">
        Já tem conta?{' '}
        <Link href={routes.signIn} className="font-semibold text-brand-primary underline-offset-2">
          Entrar
        </Link>
      </p>
    </AuthLayout>
  );
}

function CheckEmail({ email }: { readonly email: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
  }, []);
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-4">
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-brand text-2xl font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus sm:text-3xl"
      >
        Confirme seu e-mail
      </h1>
      <p className="text-lg text-ink-secondary">
        Enviamos um link de confirmação para <strong className="text-ink">{email}</strong>. Abra o
        link para ativar a conta e depois entre com sua senha.
      </p>
      <p className="text-ink-secondary">
        Não chegou? Confira a caixa de spam. Ao tentar entrar, enviamos um novo link.
      </p>
      <Link href={routes.signIn} className="font-semibold text-brand-primary underline-offset-2">
        Ir para o login
      </Link>
    </div>
  );
}
