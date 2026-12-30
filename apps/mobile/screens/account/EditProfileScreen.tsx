import {
  meResponseSchema,
  updateUserProfileRequestSchema,
  userProfileSchema,
  type MeResponse,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import {
  Form,
  PhoneField,
  SelectField,
  TextField,
  TimeField,
  formMasks,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { Screen } from '../../components/Screen';
import { Skeleton } from '../../components/Skeleton';
import { api } from '../../lib/api/client';
import { ApiRequestError, describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text } from '../../lib/theme';
import {
  profileFormFields,
  profileFormSchema,
  profilePathMap,
  timezoneOptions,
  toProfileFormValues,
  toUpdateProfileRequest,
  type ProfileFormValues,
} from './profile-form';
import { FormCard } from '../../components/FormCard';

type LoadState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly me: MeResponse }
  | { readonly status: 'error'; readonly message: string };

/** `null` em 401: o cliente já limpou a sessão local e voltou ao login. */
async function fetchMe(): Promise<LoadState | null> {
  try {
    return { status: 'ready', me: await api.request('/me', meResponseSchema) };
  } catch (error) {
    if (error instanceof ApiRequestError && error.code === 'unauthenticated') return null;
    return { status: 'error', message: describeApiError(error) };
  }
}

/** Carrega `/api/v1/me` (a sessão é revalidada pela API) e edita o perfil. */
export function EditProfileScreen() {
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  // Estado só muda no retorno da chamada; uma nova tentativa volta a "carregando" em `retry`.
  useEffect(() => {
    let active = true;
    void fetchMe().then((next) => {
      if (active && next) setState(next);
    });
    return () => {
      active = false;
    };
  }, [attempt]);
  const retry = () => {
    setState({ status: 'loading' });
    setAttempt((value) => value + 1);
  };

  if (state.status === 'loading') {
    return (
      <Screen>
        <View
          accessible
          accessibilityLabel="Carregando sua conta…"
          accessibilityLiveRegion="polite"
        >
          <Skeleton shape="form" />
        </View>
      </Screen>
    );
  }
  if (state.status === 'error') {
    return (
      <Screen>
        <Heading back title="Não foi possível carregar sua conta" />
        <Notice tone="error" live="assertive" title={state.message} />
        <Button label="Tentar novamente" onPress={retry} />
      </Screen>
    );
  }
  return <ProfileForm me={state.me} />;
}

function ProfileForm({ me }: { readonly me: MeResponse }) {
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
    const body = updateUserProfileRequestSchema.parse(toUpdateProfileRequest(values));
    try {
      const profile = await api.request('/me/profile', userProfileSchema, {
        method: 'PATCH',
        body,
      });
      store.write.setValues(toProfileFormValues(profile), { rebase: true });
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: profileFormFields, pathMap: profilePathMap });
    }
  }

  return (
    <Screen>
      <Heading
        back
        title="Editar dados"
        info="Esses dados aparecem para os negócios com quem você combina um atendimento."
      />
      <Form
        store={store}
        onSubmit={submit}
        successMessage="Dados salvos"
        submitLabel="Salvar dados"
        pendingLabel="Salvando…"
      >
        <FormCard title="Seus dados">
          <TextField name="displayName" label="Nome" autoComplete="name" textContentType="name" />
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
        </FormCard>
        <FormCard title="Horário silencioso">
          <Text style={text.small}>
            Nesse intervalo não enviamos lembretes nem avisos que possam esperar.
          </Text>
          <TimeField
            name="quietHoursStartLocal"
            label="Início do horário silencioso"
            description="Exemplo: 22:00."
          />
          <TimeField
            name="quietHoursEndLocal"
            label="Fim do horário silencioso"
            description="Exemplo: 08:00."
          />
        </FormCard>
      </Form>
    </Screen>
  );
}
