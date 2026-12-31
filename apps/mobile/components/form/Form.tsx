import type { BitStoreApi } from '@lehnihon/bit-form';
import { BitFormProvider, useBitForm } from '@lehnihon/bit-form/react-native';
import { useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type { FormErrorMapping } from '../../lib/forms/server-errors';
import { toast } from '../../lib/toast';
import { fonts, theme } from '../../lib/theme';
import { ScrollContext } from '../scroll-context';
import { type FieldTarget, FormUiContext } from './form-context';
import { useRing } from '../PressRing';

export interface FormProps<T extends object> {
  readonly store: BitStoreApi<T>;
  readonly onSubmit: (values: T) => Promise<FormErrorMapping | undefined>;
  readonly submitLabel: string;
  /** Toast mostrado quando o envio dá certo. */
  readonly successMessage?: string;
  readonly pendingLabel: string;
  readonly children: ReactNode;
  /** Busca de um campo só, que já age ao escolher: sem botão. */
  readonly hideSubmit?: boolean;
  /** O envio desfaz algo (cancelar, recusar): botão vermelho. */
  readonly danger?: boolean;
}

/**
 * Formulário do kit nativo: Bit Form (estado, máscara, resolver Zod), erro só no toast, campo
 * errado marcado (com rolagem até o primeiro) e botão com estado de envio. Dados digitados nunca são apagados.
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
  hideSubmit = false,
  danger = false,
}: FormProps<T>) {
  const form = useBitForm<T>();
  const sending = useRef(false);
  const [submitted, setSubmitted] = useState(false);
  // Só os campos que estão na tela, na ordem em que aparecem.
  const fields = useRef(new Map<string, FieldTarget>());
  const registerField = useCallback((name: string, target: FieldTarget) => {
    fields.current.set(name, target);
    return () => {
      fields.current.delete(name);
    };
  }, []);
  const context = useMemo(() => ({ submitted, registerField }), [submitted, registerField]);
  const reveal = useContext(ScrollContext);
  const pending = form.meta.isSubmitting;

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
    const first = [...fields.current].find(([name]) => invalid.includes(name))?.[1];
    if (!first?.view.current) return;
    reveal?.(first.view.current);
    if (first.focus) first.focus();
    else AccessibilityInfo.sendAccessibilityEvent(first.view.current, 'focus');
  }

  const { ring, fire } = useRing(danger ? theme.color.error : theme.color.brandPrimary);

  async function handleSubmit() {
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
        // O binding nativo do Bit Form só expõe `meta.error` em campo tocado, e enviar sem sair
        // do campo não gera blur: sem isso o 422 não apareceria no campo.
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
      <View style={styles.form}>
        {children}
        {hideSubmit ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: pending, busy: pending }}
            accessibilityLabel={pending ? pendingLabel : submitLabel}
            disabled={pending}
            onPress={() => {
              fire();
              void handleSubmit();
            }}
            style={({ pressed }) => [
              styles.submit,
              danger ? styles.submitDanger : null,
              pressed ? (danger ? styles.submitDangerPressed : styles.submitPressed) : null,
            ]}
          >
            {ring}
            {pending ? (
              <ActivityIndicator color={danger ? theme.color.error : theme.color.inverse} />
            ) : null}
            <Text style={[styles.submitText, danger ? styles.submitDangerText : null]}>
              {pending ? pendingLabel : submitLabel}
            </Text>
          </Pressable>
        )}
      </View>
    </FormUiContext.Provider>
  );
}

const styles = StyleSheet.create({
  form: { gap: theme.space[5] },
  submit: {
    minHeight: 48,
    flexDirection: 'row',
    gap: theme.space[2],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.action,
    paddingHorizontal: theme.space[5],
    // Folga vertical para a fonte ampliada do sistema; no tamanho padrão o minHeight prevalece.
    paddingVertical: theme.space[2],
  },
  submitPressed: { backgroundColor: theme.color.ink },
  submitDanger: {
    borderWidth: 1,
    borderColor: theme.color.error,
    backgroundColor: theme.color.raised,
  },
  submitDangerPressed: { backgroundColor: theme.color.subtle },
  submitDangerText: { color: theme.color.error },
  submitText: {
    fontFamily: fonts.bodySemibold,
    fontSize: theme.fontSize.md.size,
    color: theme.color.inverse,
  },
});
