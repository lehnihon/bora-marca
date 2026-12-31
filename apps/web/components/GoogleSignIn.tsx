'use client';

import type { AccountType } from '@bora-marca/contracts';

import { authClient } from '../lib/auth/client';
import { toast } from '../lib/toast';
import { ActionButton } from './ActionButton';

/** Entrada pelo Google; a tela só monta quando o servidor tem as credenciais. */
export function GoogleSignIn({
  accountType,
  nextPath,
}: {
  /** Só no cadastro: devolve o tipo escolhido, ou `undefined` se ainda não houver. */
  readonly accountType?: () => AccountType | undefined;
  readonly nextPath: string;
}) {
  async function signIn() {
    const chosen = accountType?.();
    if (accountType && !chosen) {
      toast.error('Escolha primeiro como você vai usar o app.');
      return;
    }
    const { origin } = window.location;
    const { error } = await authClient.signIn.social({
      provider: 'google',
      callbackURL: `${origin}${nextPath}`,
      errorCallbackURL: `${origin}/sign-in?google=error`,
      ...(chosen ? { requestSignUp: true, additionalData: { accountType: chosen } } : {}),
    });
    if (error) toast.error('Não foi possível entrar com o Google.');
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-3 text-sm text-ink-secondary">
        <span aria-hidden="true" className="h-px flex-1 bg-border-subtle" />
        ou
        <span aria-hidden="true" className="h-px flex-1 bg-border-subtle" />
      </p>
      <ActionButton
        onClick={signIn}
        className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-md border-2 border-border-strong bg-raised px-5 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <span aria-hidden="true" className="font-brand text-lg font-bold">
          G
        </span>
        Continuar com Google
      </ActionButton>
    </div>
  );
}
