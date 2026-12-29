'use client';

import type { PointsSummary } from '@bora-marca/contracts';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { LevelBadge } from '../../components/LevelBadge';
import { LinkGroup } from '../../components/LinkGroup';
import { Notice } from '../../components/Notice';
import { authClient } from '../../lib/auth/client';
import { routes } from '../../lib/navigation';
import { ActionButton } from '../../components/ActionButton';

const LINKS = [
  ['Editar dados', '/account/edit'],
  ['Planos e assinatura', routes.plans],
  ['Pontos e nível', '/points'],
  ['Alertas', routes.notifications],
  ['Minhas reivindicações', routes.claims],
] as const;

/** A conta de quem atende: não há tela de cliente para voltar. */
export function ProAccount({ level = null }: { readonly level?: PointsSummary | null }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setFailed(false);
    const { error } = await authClient.signOut();
    if (error) {
      setFailed(true);
      return;
    }
    router.replace(`${routes.signIn}?signed_out=1`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      {level ? <LevelBadge summary={level} href="/points" /> : null}
      <LinkGroup title="Conta" links={LINKS} />
      {failed ? (
        <Notice tone="error" role="alert" title="Não foi possível sair agora">
          Verifique sua conexão e tente novamente.
        </Notice>
      ) : null}
      <ActionButton
        onClick={() => signOut()}
        className="inline-flex min-h-11 items-center justify-center rounded-md border-2 border-border-strong bg-raised px-4 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Sair da conta
      </ActionButton>
    </div>
  );
}
