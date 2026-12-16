'use client';

import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Form, TextField } from '../../components/form';
import { Logo } from '../../components/Logo';
import { Notice } from '../../components/Notice';
import { authClient } from '../../lib/auth/client';
import { mapAuthError } from '../../lib/auth/errors';
import { signInFormSchema, type SignInFormValues } from './schemas';

/** Login do backoffice: sem cadastro aberto; papéis são concedidos por quem administra. */
export function SignInScreen({
  nextPath,
  signedOut,
}: {
  readonly nextPath: string;
  readonly signedOut: boolean;
}) {
  const router = useRouter();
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
    router.replace(nextPath);
    router.refresh();
    return undefined;
  }

  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-4 py-10"
    >
      <div className="flex items-center gap-3">
        <Logo preload />
        <span className="font-brand text-sm font-semibold text-ink">Backoffice</span>
      </div>
      <div className="flex flex-col gap-2">
        <h1 id="sign-in-title" className="font-brand text-2xl font-bold text-ink">
          Entrar no backoffice
        </h1>
        <p className="text-ink-secondary">
          Acesso restrito à equipe Bora Marca. Contas sem papel administrativo não acessam os
          módulos.
        </p>
      </div>
      {signedOut ? <Notice tone="info" role="status" title="Você saiu do backoffice" /> : null}
      <Form
        store={store}
        onSubmit={submit}
        aria-labelledby="sign-in-title"
        submitLabel="Entrar"
        pendingLabel="Entrando…"
      >
        <TextField
          name="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          inputMode="email"
        />
        <TextField name="password" label="Senha" type="password" autoComplete="current-password" />
      </Form>
    </main>
  );
}
