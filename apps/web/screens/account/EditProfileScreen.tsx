'use client';

import {
  updateUserProfileRequestSchema,
  userProfileSchema,
  type MeResponse,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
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
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  profileFormFields,
  profileFormSchema,
  profilePathMap,
  timezoneOptions,
  toProfileFormValues,
  toUpdateProfileRequest,
  type ProfileFormValues,
} from './profile-form';
import { PhotoForm } from './PhotoForm';

export function EditProfileScreen({ me }: { readonly me: MeResponse }) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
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

  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading
        id="profile-title"
        title="Editar dados"
        lead="Esses dados aparecem para os negócios com quem você combina um atendimento."
      />
      <PhotoForm profile={me.profile} />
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
          <legend className="font-brand text-lg font-semibold text-ink">Horário silencioso</legend>
          <p className="-mt-2 text-ink-secondary">
            Nesse intervalo não enviamos lembretes nem avisos que possam esperar.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TimeField name="quietHoursStartLocal" label="Início" description="Exemplo: 22:00." />
            <TimeField name="quietHoursEndLocal" label="Fim" description="Exemplo: 08:00." />
          </div>
        </fieldset>
      </Form>
    </div>
  );
}
