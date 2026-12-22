'use client';

import {
  updateUserProfileRequestSchema,
  userProfileSchema,
  type MeResponse,
  type MyPlan,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import type { CreditBalance } from '@bora-marca/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import {
  Form,
  PhoneField,
  SelectField,
  TextField,
  TimeField,
  formMasks,
} from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { authClient } from '../../lib/auth/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { routes } from '../../lib/navigation';
import {
  profileFormFields,
  profileFormSchema,
  profilePathMap,
  timezoneOptions,
  toProfileFormValues,
  toUpdateProfileRequest,
  type ProfileFormValues,
} from './profile-form';
import { CreditStatus } from '../../components/CreditStatus';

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

export function AccountScreen({
  me,
  plan,
  credits,
}: {
  readonly me: MeResponse;
  readonly plan: MyPlan | null;
  readonly credits: CreditBalance | null;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const [store] = useState(() =>
    createBitStore<ProfileFormValues>({
      initialValues: toProfileFormValues(me.profile),
      fields: {
        phone: { mask: formMasks.phone },
        quietHoursStartLocal: { mask: formMasks.time },
        quietHoursEndLocal: { mask: formMasks.time },
      },
      validation: { resolver: zodResolver(profileFormSchema) },
    }),
  );

  async function submit(values: ProfileFormValues) {
    setSaved(false);
    const body = updateUserProfileRequestSchema.parse(toUpdateProfileRequest(values));
    try {
      const profile = await api.request('/me/profile', userProfileSchema, {
        method: 'PATCH',
        body,
      });
      store.write.setValues(toProfileFormValues(profile), { rebase: true });
      setSaved(true);
      router.refresh();
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: profileFormFields, pathMap: profilePathMap });
    }
  }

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
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
      <section aria-labelledby="profile-title" className="flex max-w-xl flex-col gap-6">
        <PageHeading
          id="profile-title"
          title="Sua conta"
          lead="Esses dados aparecem para os negócios com quem você combina um atendimento."
        />
        <Plans plan={plan} />
        <Link href={routes.plans} className="min-h-11 w-fit text-brand-primary underline">
          Ver planos e assinatura
        </Link>
        {credits ? <CreditStatus credits={credits} /> : null}
        {saved ? <Notice tone="success" role="status" title="Dados salvos" /> : null}
        <Form
          store={store}
          onSubmit={submit}
          aria-labelledby="profile-title"
          submitLabel="Salvar dados"
          pendingLabel="Salvando…"
        >
          <TextField name="displayName" label="Nome" autoComplete="name" />
          <PhoneField
            name="phone"
            label="Telefone"
            optional
            description="Com DDD. Usado para o negócio falar com você pelo WhatsApp."
          />
          <SelectField
            name="timezone"
            label="Fuso horário"
            options={timezoneOptions(me.profile.timezone)}
            description="Horários de agendamentos e lembretes seguem este fuso."
          />
          <fieldset className="flex flex-col gap-4">
            <legend className="font-brand text-lg font-semibold text-ink">
              Horário silencioso
            </legend>
            <p className="-mt-2 text-ink-secondary">
              Nesse intervalo não enviamos lembretes nem avisos que possam esperar.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TimeField name="quietHoursStartLocal" label="Início" description="Exemplo: 22:00." />
              <TimeField name="quietHoursEndLocal" label="Fim" description="Exemplo: 08:00." />
            </div>
          </fieldset>
        </Form>
      </section>
      <aside
        aria-labelledby="session-title"
        className="flex flex-col gap-3 border-t border-border-subtle pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6"
      >
        <h2 id="session-title" className="font-brand text-lg font-semibold text-ink">
          Acesso
        </h2>
        <p className="break-words text-ink-secondary">
          Conectado como <strong className="text-ink">{me.user.email}</strong>
        </p>
        {signOutError ? (
          <Notice tone="error" role="alert" title="Não foi possível sair agora">
            Verifique sua conexão e tente novamente.
          </Notice>
        ) : null}
        <Link
          href={routes.appointments}
          className="inline-flex min-h-11 items-center text-brand-primary underline"
        >
          Meus horários
        </Link>
        <Link
          href="/points"
          className="inline-flex min-h-11 items-center text-brand-primary underline"
        >
          Pontos e nível
        </Link>
        <Link
          href={routes.requests}
          className="inline-flex min-h-11 items-center text-brand-primary underline"
        >
          Meus pedidos de orçamento
        </Link>
        <Link
          href={routes.orders}
          className="inline-flex min-h-11 items-center text-brand-primary underline"
        >
          Meus pedidos de produtos
        </Link>
        <Link
          href={routes.notifications}
          className="inline-flex min-h-11 items-center text-brand-primary underline"
        >
          Avisos e lembretes
        </Link>
        <Link
          href={routes.claims}
          className="inline-flex min-h-11 items-center text-brand-primary underline"
        >
          Minhas reivindicações
        </Link>
        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex min-h-11 items-center justify-center rounded-md border-2 border-border-strong bg-raised px-4 font-semibold text-ink hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          Sair da conta
        </button>
      </aside>
    </div>
  );
}
