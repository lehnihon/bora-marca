'use client';

import type { BitStoreApi } from '@lehnihon/bit-form';
import { BitFormProvider, useBitForm } from '@lehnihon/bit-form/react';
import { useCallback, useMemo, useState, type ReactNode, type SyntheticEvent } from 'react';

import type { FormErrorMapping } from '../../lib/forms/server-errors';
import { ErrorSummary, type SummaryItem } from './ErrorSummary';
import { FormUiContext } from './form-context';
import { SubmitButton } from './SubmitButton';

export interface FormProps<T extends object> {
  readonly store: BitStoreApi<T>;
  /** Envia os valores; devolve erros mapeados (422, auth, rede) ou nada em caso de sucesso. */
  readonly onSubmit: (values: T) => Promise<FormErrorMapping | undefined>;
  readonly submitLabel: string;
  readonly pendingLabel: string;
  readonly children: ReactNode;
  /** Nome acessível do formulário quando não há título visível associado. */
  readonly 'aria-labelledby'?: string;
  readonly footer?: ReactNode;
  /** Busca de um campo só: Enter envia; o botão existe para teclado e leitor de tela. */
  readonly hideSubmit?: boolean;
  /** Etapa intermediária de um fluxo: ainda não há o que enviar. */
  readonly noSubmit?: boolean;
}

/**
 * Formulário do kit: Bit Form (estado, máscara, resolver Zod) + resumo de erros que recebe
 * foco no envio inválido, erros de servidor nos campos e botão com estado de envio.
 * Os dados digitados nunca são apagados por erro.
 */
export function Form<T extends object>(props: FormProps<T>) {
  return (
    <BitFormProvider store={props.store}>
      <FormBody {...props} />
    </BitFormProvider>
  );
}

function FormBody<T extends object>({
  store,
  onSubmit,
  submitLabel,
  pendingLabel,
  children,
  footer,
  hideSubmit = false,
  noSubmit = false,
  ...rest
}: FormProps<T>) {
  const form = useBitForm<T>();
  const [submitted, setSubmitted] = useState(false);
  const [serverSummary, setServerSummary] = useState<string[]>([]);
  const [summaryKey, setSummaryKey] = useState(0);
  const [labels, setLabels] = useState<Readonly<Record<string, string>>>({});
  const registerLabel = useCallback((name: string, label: string) => {
    setLabels((current) => (current[name] === label ? current : { ...current, [name]: label }));
  }, []);
  const context = useMemo(() => ({ submitted, registerLabel }), [submitted, registerLabel]);

  const fieldItems: SummaryItem[] = submitted
    ? Object.entries(form.getErrors() as Record<string, string | undefined>)
        .filter((entry): entry is [string, string] => Boolean(entry[1]))
        .map(([name, message]) => ({ name, label: labels[name], message }))
    : [];
  const items: SummaryItem[] = [...serverSummary.map((message) => ({ message })), ...fieldItems];

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (noSubmit) return;
    setSubmitted(true);
    setServerSummary([]);
    const result = await store.write.submit(async (values) => {
      const mapping = await onSubmit(values);
      if (mapping) {
        if (Object.keys(mapping.fieldErrors).length > 0) {
          store.write.setServerErrors(mapping.fieldErrors);
        }
        setServerSummary(mapping.summary);
      }
    });
    if (result.status === 'failed') {
      setServerSummary([
        'Algo falhou do nosso lado. Os dados preenchidos continuam aqui; tente novamente.',
      ]);
    }
    // Novo foco no resumo a cada tentativa com erro (invalid ou erros de servidor).
    setSummaryKey((key) => key + 1);
  }

  return (
    <FormUiContext.Provider value={context}>
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5"
        {...rest}
      >
        <ErrorSummary items={items} focusKey={summaryKey} />
        {children}
        {noSubmit ? null : (
          <div className={hideSubmit ? 'sr-only focus-within:not-sr-only' : 'contents'}>
            <SubmitButton
              pending={form.meta.isSubmitting}
              label={submitLabel}
              pendingLabel={pendingLabel}
            />
          </div>
        )}
        {footer}
      </form>
    </FormUiContext.Provider>
  );
}
