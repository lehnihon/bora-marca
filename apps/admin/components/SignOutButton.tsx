'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { authClient } from '../lib/auth/client';
import { cn } from '../lib/cn';
import { routes } from '../lib/navigation';
import { ActionButton } from '../components/ActionButton';

export function SignOutButton({ className }: { readonly className?: string }) {
  const router = useRouter();
  const [state, setState] = useState<'idle' | 'pending' | 'failed'>('idle');
  async function signOut() {
    setState('pending');
    const { error } = await authClient.signOut();
    if (error) {
      setState('failed');
      return;
    }
    router.replace(`${routes.signIn}?signed_out=1`);
    router.refresh();
  }
  return (
    <span className="inline-flex flex-col gap-1">
      <ActionButton
        onClick={() => signOut()}
        disabled={state === 'pending'}
        className={cn(
          'inline-flex min-h-11 items-center justify-center rounded-sm border border-border-strong bg-raised px-3 text-sm font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-progress',
          className,
        )}
      >
        {state === 'pending' ? 'Saindo…' : 'Sair'}
      </ActionButton>
      {state === 'failed' ? (
        <span role="alert" className="text-sm font-semibold text-error">
          Não foi possível sair. Tente novamente.
        </span>
      ) : null}
    </span>
  );
}
