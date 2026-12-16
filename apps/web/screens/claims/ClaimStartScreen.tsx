'use client';

import { claimSchema } from '@bora-marca/contracts';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { routes } from '../../lib/navigation';

export function ClaimStartScreen({ slug, name }: { readonly slug: string; readonly name: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setPending(true);
    setError(null);
    try {
      const claim = await api.request(`/profiles/${slug}/claims`, claimSchema, { method: 'POST' });
      router.push(`${routes.claims}/${claim.id}`);
    } catch (caught) {
      setError(describeApiError(caught));
      setPending(false);
    }
  }

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading title={`Reivindicar ${name}`} />
      <p className="text-ink">
        Para assumir o perfil, você confirma um código enviado ao contato comercial ou envia o CNPJ
        com um comprovante para análise.
      </p>
      {error ? <Notice tone="error" role="alert" title={error} /> : null}
      <button
        type="button"
        disabled={pending}
        onClick={() => void start()}
        className="inline-flex min-h-11 w-fit items-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
      >
        {pending ? 'Abrindo…' : 'Começar reivindicação'}
      </button>
    </div>
  );
}
