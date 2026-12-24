import {
  type AvailabilityException,
  availabilityExceptionSchema,
  type ManagedStaff,
  managedStaffSchema,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import {
  DateField,
  Form,
  formMasks,
  SelectField,
  TextField,
  TimeField,
} from '../../components/form';
import { Heading } from '../../components/Heading';
import { Notice } from '../../components/Notice';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { describeApiError } from '../../lib/api/errors';
import { mapSubmitError } from '../../lib/forms/server-errors';
import { text, theme } from '../../lib/theme';
import {
  blockFormSchema,
  type BlockFormValues,
  EVERYONE,
  formatBlock,
  toBlockInput,
} from './block-form';
import { toast } from '../../lib/toast';

const empty: BlockFormValues = {
  staffId: EVERYONE,
  date: '',
  start: '',
  endDate: '',
  end: '',
  reason: '',
};

/** Folgas, feriados e imprevistos do negócio. Bloquear não cancela o que já foi marcado. */
export function BlocksScreen({ businessId }: { readonly businessId: string }) {
  const base = `/businesses/${encodeURIComponent(businessId)}`;
  const path = `${base}/availability/exceptions`;
  const { resource, reload } = useResource(businessId, async () => {
    const [staff, blocks] = await Promise.all([
      api.requestPage(`${base}/staff?limit=100`, managedStaffSchema),
      api.requestPage(`${path}?limit=100`, availabilityExceptionSchema),
    ]);
    return { staff: staff.items, blocks: blocks.items };
  });
  return (
    <Screen>
      <Heading title="Bloqueios" info="Bloquear não cancela o que já foi marcado." />
      <ResourceView
        shape="cards"
        resource={resource}
        loading="Carregando os bloqueios…"
        onRetry={reload}
      >
        {(data) => <Body path={path} {...data} onChange={reload} />}
      </ResourceView>
    </Screen>
  );
}

function Body({
  path,
  staff,
  blocks,
  onChange,
}: {
  readonly path: string;
  readonly staff: readonly ManagedStaff[];
  readonly blocks: readonly AvailabilityException[];
  readonly onChange: () => void;
}) {
  const who = (staffId: string | null) =>
    staff.find((member) => member.id === staffId)?.displayName ?? 'Negócio inteiro';

  async function remove(id: string) {
    try {
      await api.request(`${path}/${id}`, availabilityExceptionSchema, { method: 'DELETE' });
      toast.success('Bloqueio removido');
      onChange();
    } catch (caught) {
      toast.error(describeApiError(caught));
    }
  }

  return (
    <View style={{ gap: theme.space[5] }}>
      {blocks.length === 0 ? <Notice tone="info" title="Nenhum bloqueio cadastrado" /> : null}
      {blocks.map((block) => (
        <Card key={block.id}>
          <Text style={text.label}>{formatBlock(block)}</Text>
          <Text style={text.body}>
            {who(block.staffId)}
            {block.reason ? ` · ${block.reason}` : ''}
          </Text>
          <Button
            label="Remover"
            variant="danger"
            hint={`Remove o bloqueio de ${formatBlock(block)}`}
            onPress={() => remove(block.id)}
          />
        </Card>
      ))}
      <BlockForm path={path} staff={staff} onSaved={onChange} />
    </View>
  );
}

function BlockForm({
  path,
  staff,
  onSaved,
}: {
  readonly path: string;
  readonly staff: readonly ManagedStaff[];
  readonly onSaved: () => void;
}) {
  const [store] = useState(() =>
    createBitStore<BlockFormValues>({
      initialValues: empty,
      fields: {
        date: { mask: formMasks.date },
        endDate: { mask: formMasks.date },
        start: { mask: formMasks.time },
        end: { mask: formMasks.time },
      },
      validation: { resolver: zodResolver(blockFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      successMessage="Período bloqueado"
      submitLabel="Bloquear período"
      pendingLabel="Bloqueando…"
      onSubmit={async (values) => {
        try {
          await api.request(path, availabilityExceptionSchema, {
            method: 'POST',
            body: toBlockInput(values),
          });
          onSaved();
          return undefined;
        } catch (caught) {
          return mapSubmitError(caught, {
            fields: ['staffId', 'start', 'end', 'reason'],
            pathMap: { startsAt: 'start', endsAt: 'end' },
          });
        }
      }}
    >
      <SelectField
        name="staffId"
        label="Quem não vai atender"
        options={[
          { value: EVERYONE, label: 'Negócio inteiro' },
          ...staff.map((member) => ({ value: member.id, label: member.displayName })),
        ]}
      />
      <DateField name="date" label="Data de início" />
      <TimeField name="start" label="Hora de início" />
      <DateField name="endDate" label="Data de fim" optional />
      <TimeField name="end" label="Hora de fim" />
      <TextField name="reason" label="Motivo" optional />
    </Form>
  );
}
