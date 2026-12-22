'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { Form, TextField } from '../../components/form';
import { authClient } from '../../lib/auth/client';
import { mapAuthError } from '../../lib/auth/errors';
import { routes } from '../../lib/navigation';
import { AuthLayout } from './AuthLayout';
import { signUpFormSchema, type SignUpFormValues } from './schemas';

export function SignUpScreen() {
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
      // A API envia o link de confirmação; após confirmar, a pessoa volta para o login.
      callbackURL: `${window.location.origin}${routes.signIn}?verified=1`,
    });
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
      </Form>
      <p className="text-ink-secondary">
        Já tem conta?{' '}
        <Link
          href={routes.signIn}
          className="font-semibold text-brand-primary underline underline-offset-2"
        >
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
      <Link
        href={routes.signIn}
        className="font-semibold text-brand-primary underline underline-offset-2"
      >
        Ir para o login
      </Link>
    </div>
  );
}
