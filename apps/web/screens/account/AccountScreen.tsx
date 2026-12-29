'use client';

import type { CreditBalance, MeResponse, MyPlan, PointsSummary } from '@bora-marca/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AlertBell } from '../../components/AlertBell';
import { BusinessMark } from '../../components/BusinessMark';
import { ButtonLink } from '../../components/ButtonLink';
import { PlusIcon } from '../../components/icons';
import { ViewerLocation } from '../../components/ViewerLocation';
import { LevelBadge } from '../../components/LevelBadge';
import { LinkGroup } from '../../components/LinkGroup';
import { Notice } from '../../components/Notice';
import { authClient } from '../../lib/auth/client';
import { routes } from '../../lib/navigation';
import { ActionButton } from '../../components/ActionButton';

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

function Plans({ plan }: { readonly plan: MyPlan | null }) {
  if (!plan || (!plan.customerPro && plan.professional.length === 0)) return null;
  return (
    <div className="flex flex-col gap-1">
      {plan.customerPro ? (
        <p>
          <strong className="text-ink">Cliente Pro</strong> até{' '}
          {day.format(new Date(plan.customerPro.endsAt))}. É o seu plano ativo, não uma verificação.
        </p>
      ) : null}
      {plan.professional.map((item) => (
        <p key={item.businessName} className="break-words">
          Plano Profissional Plus de {item.businessName} até {day.format(new Date(item.endsAt))}.
        </p>
      ))}
    </div>
  );
}

const GROUPS = [
  {
    title: 'Meus',
    links: [
      ['Favoritos', '/account/favorites'],
      ['Minhas propostas', routes.requests],
      ['Minha agenda', routes.appointments],
    ],
  },
  {
    title: 'Conta',
    links: [
      ['Pontos e nível', '/points'],
      ['Ver planos e assinatura', routes.plans],
      ['Alertas', routes.notifications],
    ],
  },
] as const;

export function AccountScreen({
  me,
  plan,
  credits,
  level = null,
  favorites = null,
  location = null,
}: {
  /** Cidade e se já há bairro guardado, para ligar ou apagar a localização. */
  readonly location?: { readonly city: string; readonly located: boolean } | null;
  /** Pontos e total de favoritos; `null` quando não carregaram. */
  readonly level?: PointsSummary | null;
  readonly favorites?: number | null;
  readonly me: MeResponse;
  readonly plan: MyPlan | null;
  readonly credits: CreditBalance | null;
}) {
  const router = useRouter();
  const [signOutError, setSignOutError] = useState(false);

  async function signOut() {
    setSignOutError(false);
    const { error } = await authClient.signOut();
    if (error) {
      setSignOutError(true);
      return;
    }
    router.replace(`${routes.signIn}?signed_out=1`);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="-mx-4 -mt-6 flex flex-col items-center gap-2 rounded-b-2xl bg-brand-primary p-6 text-center text-inverse sm:-mx-6 md:mx-0 md:mt-0 md:rounded-lg">
        <div className="self-end md:hidden">
          <AlertBell inverse />
        </div>
        <div className="relative">
          <BusinessMark
            name={me.profile.displayName}
            url={me.profile.photoUrl}
            className="size-28 rounded-full border-4 border-brand-accent text-3xl"
          />
          <Link
            href="/account/edit"
            aria-label="Trocar foto"
            className="absolute -right-1 -bottom-1 flex size-11 items-center justify-center rounded-full bg-action-accent text-ink no-underline"
          >
            <PlusIcon />
          </Link>
        </div>
        <h1 className="font-brand text-2xl font-semibold break-words text-inverse">
          {me.profile.displayName}
        </h1>
        <p className="text-sm break-all">{me.user.email}</p>
        <ButtonLink href="/account/edit" variant="secondary">
          Editar dados
        </ButtonLink>
      </div>
      {location ? <ViewerLocation city={location.city} active={location.located} /> : null}
      {level ? <LevelBadge summary={level} href="/points" /> : null}
      <ul aria-label="Resumo" className="grid grid-cols-2 gap-2">
        {[
          {
            label: 'Propostas',
            value: credits ? `${String(credits.balance)}/${String(credits.limit)}` : '–',
            href: routes.requests,
          },
          { label: 'Favoritos', value: favorites ?? '–', href: '/account/favorites' },
        ].map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              className="flex h-full flex-col items-center rounded-lg border border-border-subtle bg-raised p-3 text-center hover:bg-subtle hover:no-underline"
            >
              <strong className="font-brand text-lg break-words text-ink">{item.value}</strong>
              <span className="text-sm text-ink-secondary">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Plans plan={plan} />
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start">
        {GROUPS.map((group) => (
          <LinkGroup key={group.title} title={group.title} links={group.links} />
        ))}
      </div>
      {signOutError ? (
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
