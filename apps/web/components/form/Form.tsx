'use client';

import type { BitStoreApi } from '@lehnihon/bit-form';
import { BitFormProvider, useBitForm } from '@lehnihon/bit-form/react';
import { useCallback, useMemo, useRef, useState, type ReactNode, type SyntheticEvent } from 'react';

import type { FormErrorMapping } from '../../lib/forms/server-errors';
import { toast } from '../../lib/toast';
import { fieldId, FormUiContext } from './form-context';
import { SubmitButton } from './SubmitButton';

export interface FormProps<T extends object> {
  readonly store: BitStoreApi<T>;
  /** Envia os valores; devolve erros mapeados (422, auth, rede) ou nada em caso de sucesso. */
  readonly onSubmit: (values: T) => Promise<FormErrorMapping | undefined>;
  readonly submitLabel: string;
  /** Toast mostrado quando o envio dá certo. */
  readonly successMessage?: string;
  readonly pendingLabel: string;
  readonly children: ReactNode;
  /** Nome acessível do formulário quando não há título visível associado. */
  readonly 'aria-labelledby'?: string;
  readonly footer?: ReactNode;
  /** Busca de um campo só: Enter envia; o botão existe para teclado e leitor de tela. */
  readonly hideSubmit?: boolean;
  /** Etapa intermediária de um fluxo: ainda não há o que enviar. */
  readonly noSubmit?: boolean;
  /** O envio desfaz algo (cancelar, recusar): botão vermelho. */
  readonly danger?: boolean;
}

/**
 * Formulário do kit: Bit Form (estado, máscara, resolver Zod) + erro só no toast, campo
 * errado marcado (com foco no primeiro) e botão com estado de envio.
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
  successMessage,
  pendingLabel,
  children,
  footer,
  hideSubmit = false,
  noSubmit = false,
  danger = false,
  ...rest
}: FormProps<T>) {
  const form = useBitForm<T>();
  const sending = useRef(false);
  const [submitted, setSubmitted] = useState(false);
  // Só os campos que estão na tela, na ordem em que aparecem.
  const fields = useRef(new Set<string>());
  const registerField = useCallback((name: string) => {
    fields.current.add(name);
    return () => {
      fields.current.delete(name);
    };
  }, []);
  const context = useMemo(() => ({ submitted, registerField }), [submitted, registerField]);

  // O aviso deste formulário, para o envio seguinte não empilhar outro por cima.
  const warned = useRef('');
  function warn(message: string) {
    warned.current = message;
    toast.error(message);
  }

  /** Um toast por envio; erro sem campo na tela vai escrito nele, para nunca falhar calado. */
  function report(errors: Readonly<Record<string, unknown>>, summary: readonly string[]) {
    const invalid = Object.keys(errors).filter((name) => Boolean(errors[name]));
    const hidden = invalid
      .filter((name) => !fields.current.has(name))
      .flatMap((name) => [errors[name]].flat().slice(0, 1))
      .map(String);
    const messages = [...new Set([...summary, ...hidden])];
    warn(messages.join(' ') || 'Revise os campos marcados');
    const first = [...fields.current].find((name) => invalid.includes(name));
    const target = first ? document.getElementById(fieldId(first)) : null;
    // Grupos (rádio, calendário) levam o id no contêiner: o foco vai no primeiro controle.
    const controls = 'input, textarea, select, button, [tabindex]';
    const control = target?.matches(controls)
      ? target
      : target?.querySelector<HTMLElement>(controls);
    control?.focus();
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (noSubmit) return;
    // Trava síncrona: dois toques antes do re-render não enviam duas vezes.
    if (sending.current) return;
    sending.current = true;
    setSubmitted(true);
    for (const item of toast.snapshot()) {
      if (item.message === warned.current) toast.dismiss(item.id);
    }
    // Fica falso quando a validação local barra o envio.
    const attempt = { sent: false };
    const result = await store.write.submit(async (values) => {
      attempt.sent = true;
      const mapping = await onSubmit(values);
      if (!mapping) {
        if (successMessage) toast.success(successMessage);
        return;
      }
      const paths = Object.keys(mapping.fieldErrors);
      if (paths.length > 0) {
        store.write.setServerErrors(mapping.fieldErrors);
        // Com envio por Enter o campo não perde o foco: sem isso o 422 não apareceria nele.
        store.write.markFieldsTouched(paths);
      }
      report(mapping.fieldErrors, mapping.summary);
    });
    sending.current = false;
    if (result.status === 'failed') {
      warn('Algo falhou do nosso lado. Os dados preenchidos continuam aqui; tente novamente.');
    } else if (!attempt.sent) {
      report(store.read.getState().errors, []);
    }
  }

  return (
    <FormUiContext.Provider value={context}>
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-5"
        {...rest}
      >
        {children}
        {noSubmit ? null : (
          <div className={hideSubmit ? 'sr-only focus-within:not-sr-only' : 'contents'}>
            <SubmitButton
              pending={form.meta.isSubmitting}
              label={submitLabel}
              pendingLabel={pendingLabel}
              danger={danger}
            />
          </div>
        )}
        {footer}
      </form>
    </FormUiContext.Provider>
  );
}
