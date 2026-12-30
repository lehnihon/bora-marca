'use client';

import { claimSchema } from '@bora-marca/contracts';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { routes } from '../../lib/navigation';
import { toast } from '../../lib/toast';
import { ActionButton } from '../../components/ActionButton';

export function ClaimStartScreen({ slug, name }: { readonly slug: string; readonly name: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function start() {
    setPending(true);
    try {
      const claim = await api.request(`/profiles/${slug}/claims`, claimSchema, { method: 'POST' });
      router.replace(`${routes.claims}/${claim.id}?created=1`);
    } catch (caught) {
      toast.error(describeApiError(caught));
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeading back="/search" title={`Reivindicar ${name}`} />
      <p className="text-ink">
        Para assumir o perfil, você confirma um código enviado ao contato comercial ou envia o CNPJ
        com um comprovante para análise.
      </p>
      <ActionButton
        disabled={pending}
        onClick={() => start()}
        className="inline-flex min-h-11 w-fit items-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
      >
        {pending ? 'Abrindo…' : 'Começar reivindicação'}
      </ActionButton>
    </div>
  );
}
