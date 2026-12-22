'use client';

import {
  type AdminPointLedger,
  adminPointLedgerSchema,
  type PointRule,
} from '@bora-marca/contracts';
import { createBitStore } from '@lehnihon/bit-form';
import { zodResolver } from '@lehnihon/bit-form/resolvers/zod';
import { useState } from 'react';

import { Form, TextareaField, TextField } from '../../components/form';
import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { api } from '../../lib/api/client';
import { mapSubmitError } from '../../lib/forms/server-errors';
import {
  type LookupFormValues,
  lookupFormSchema,
  type ReversalFormValues,
  reversalFormSchema,
} from './point-forms';

const RULE: Record<PointRule, string> = {
  recurrence_completed: 'Recontratação',
  review_published: 'Avaliação publicada',
  punctuality_confirmed: 'Pontualidade',
  profile_completed: 'Perfil completo',
  admin_adjustment: 'Ajuste da equipe',
  reversal: 'Estorno',
};

const day = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/** Estorno manual de pontos. O lançamento original fica; entra um compensatório e o motivo vai à auditoria. */
export function PointsScreen() {
  const [ledger, setLedger] = useState<AdminPointLedger | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [store] = useState(() =>
    createBitStore<LookupFormValues>({
      initialValues: { userEmail: '' },
      validation: { resolver: zodResolver(lookupFormSchema) },
    }),
  );
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading
        title="Pontos"
        lead="Estorne um lançamento indevido. O histórico não é apagado e créditos já ganhos por nível continuam."
      />
      <div role="status" aria-live="polite">
        {status ? <Notice tone="success" title={status} /> : null}
      </div>
      <Form
        store={store}
        aria-label="Buscar extrato"
        submitLabel="Ver extrato"
        pendingLabel="Buscando…"
        onSubmit={async (values) => {
          setStatus(null);
          setLedger(null);
          setSelected(null);
          try {
            setLedger(
              await api.request('/admin/point-lookups', adminPointLedgerSchema, {
                method: 'POST',
                body: { userEmail: values.userEmail.trim() },
              }),
            );
            return undefined;
          } catch (error) {
            return mapSubmitError(error, { fields: ['userEmail'] });
          }
        }}
      >
        <TextField name="userEmail" label="E-mail da conta" />
      </Form>
      {ledger ? (
        <section aria-labelledby="ledger-title" className="flex flex-col gap-3">
          <h2 id="ledger-title" className="font-brand text-lg font-semibold text-ink">
            Extrato: {ledger.points} pontos
          </h2>
          {ledger.entries.length === 0 ? <p>Nenhum lançamento.</p> : null}
          <ul className="flex flex-col divide-y divide-border-subtle">
            {ledger.entries.map((entry) => {
              const name = `${entry.points > 0 ? '+' : ''}${String(entry.points)} · ${RULE[entry.rule]} em ${day.format(new Date(entry.createdAt))}`;
              return (
                <li key={entry.id} className="flex flex-col gap-2 py-3">
                  <span className="text-ink">{name}</span>
                  {entry.reversible ? (
                    <button
                      type="button"
                      aria-expanded={selected === entry.id}
                      aria-label={`Estornar ${name}`}
                      className="min-h-11 w-fit font-semibold text-brand-primary underline"
                      onClick={() => {
                        setSelected(selected === entry.id ? null : entry.id);
                      }}
                    >
                      Estornar
                    </button>
                  ) : null}
                  {selected === entry.id ? (
                    <ReversalForm
                      transactionId={entry.id}
                      onDone={(next) => {
                        setLedger(next);
                        setSelected(null);
                        setStatus(
                          `Lançamento estornado. Saldo atual: ${String(next.points)} pontos.`,
                        );
                      }}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function ReversalForm({
  transactionId,
  onDone,
}: {
  readonly transactionId: string;
  readonly onDone: (ledger: AdminPointLedger) => void;
}) {
  const [store] = useState(() =>
    createBitStore<ReversalFormValues>({
      initialValues: { reason: '' },
      validation: { resolver: zodResolver(reversalFormSchema) },
    }),
  );
  return (
    <Form
      store={store}
      aria-label="Motivo do estorno"
      submitLabel="Confirmar estorno"
      pendingLabel="Estornando…"
      onSubmit={async (values) => {
        try {
          onDone(
            await api.request('/admin/point-reversals', adminPointLedgerSchema, {
              method: 'POST',
              body: { transactionId, reason: values.reason.trim() },
            }),
          );
          return undefined;
        } catch (error) {
          return mapSubmitError(error, { fields: ['reason'] });
        }
      }}
    >
      <TextareaField name="reason" label="Motivo" rows={3} maxLength={500} />
    </Form>
  );
}
