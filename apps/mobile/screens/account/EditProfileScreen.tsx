import {
  meResponseSchema,
  updateUserProfileRequestSchema,
  userProfileSchema,
  type MeResponse,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { Avatar } from '../../components/Avatar';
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
import { PhotoUpload } from '../../components/PhotoUpload';
import { Screen } from '../../components/Screen';
import { api } from '../../lib/api/client';
import { ApiRequestError, describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import {
  profileFormFields,
  profileFormSchema,
  profilePathMap,
  timezoneOptions,
  toProfileFormValues,
  toUpdateProfileRequest,
  type ProfileFormValues,
} from './profile-form';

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

/** Carrega `/api/v1/me` (a sessão é revalidada pela API) e edita foto e perfil. */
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
        <View accessibilityLiveRegion="polite" style={{ gap: theme.space[3] }}>
          <ActivityIndicator color={theme.color.action} />
          <Text style={text.body}>Carregando sua conta…</Text>
        </View>
      </Screen>
    );
  }
  if (state.status === 'error') {
    return (
      <Screen>
        <Heading title="Não foi possível carregar sua conta" />
        <Notice tone="error" live="assertive" title={state.message} />
        <Button label="Tentar novamente" onPress={retry} />
      </Screen>
    );
  }
  return <ProfileForm me={state.me} onChanged={retry} />;
}

function ProfileForm({
  me,
  onChanged,
}: {
  readonly me: MeResponse;
  readonly onChanged: () => void;
}) {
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
      return undefined;
    } catch (error) {
      return mapSubmitError(error, { fields: profileFormFields, pathMap: profilePathMap });
    }
  }

  return (
    <Screen>
      <Heading
        title="Editar dados"
        lead="Esses dados aparecem para os negócios com quem você combina um atendimento."
      />
      <Photo profile={me.profile} onChanged={onChanged} />
      {saved ? <Notice tone="success" live="polite" title="Dados salvos" /> : null}
      <Form store={store} onSubmit={submit} submitLabel="Salvar dados" pendingLabel="Salvando…">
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
        <Text style={text.heading} accessibilityRole="header">
          Horário silencioso
        </Text>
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
      </Form>
    </Screen>
  );
}

/** Foto opcional e privada: o negócio só a vê depois da contratação (ADR 0023). */
function Photo({
  profile,
  onChanged,
}: {
  readonly profile: MeResponse['profile'];
  readonly onChanged: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const save = async (mediaId: string | null) => {
    await api.request('/me/photo', userProfileSchema, { method: 'PUT', body: { mediaId } });
    onChanged();
  };
  return (
    <View style={{ gap: theme.space[3] }}>
      <Avatar name={profile.displayName} uri={profile.photoUrl} size={96} />
      <Text style={text.small}>Opcional. O negócio só vê depois que você contratar.</Text>
      <PhotoUpload
        target={{ purpose: 'customer_photo', contextId: profile.id }}
        label="Foto de perfil"
        submitLabel="Salvar foto"
        attach={save}
      />
      {profile.photoUrl ? (
        <Button
          label="Remover foto"
          variant="danger"
          onPress={() => {
            setFailed(false);
            void save(null).catch(() => {
              setFailed(true);
            });
          }}
        />
      ) : null}
      {failed ? (
        <Notice tone="error" live="assertive" title="Não foi possível remover a foto agora" />
      ) : null}
    </View>
  );
}
