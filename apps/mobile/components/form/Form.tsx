import type { BitStoreApi } from '@lehnihon/bit-form';
import { BitFormProvider, useBitForm } from '@lehnihon/bit-form/react-native';
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import type { FormErrorMapping } from '../../lib/forms/server-errors';
import { toast } from '../../lib/toast';
import { fonts, theme } from '../../lib/theme';
import { ErrorSummary, type SummaryItem } from './ErrorSummary';
import { FormUiContext } from './form-context';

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
}

/**
 * Formulário do kit nativo: Bit Form (estado, máscara, resolver Zod), resumo focado no envio com
 * erro, erros de servidor nos campos e botão com estado de envio. Dados digitados nunca são apagados.
 */
export function Form<T extends object>(props: FormProps<T>) {
  return (
    <BitFormProvider store={props.store}>
      <FormBody {...props} />
    </BitFormProvider>
  );
}

interface FieldEntry {
  readonly label: string;
  readonly focus?: (() => void) | undefined;
}

function FormBody<T extends object>({
  store,
  onSubmit,
  submitLabel,
  successMessage,
  pendingLabel,
  children,
  hideSubmit = false,
}: FormProps<T>) {
  const form = useBitForm<T>();
  const sending = useRef(false);
  const [submitted, setSubmitted] = useState(false);
  const [serverSummary, setServerSummary] = useState<string[]>([]);
  const [summaryKey, setSummaryKey] = useState(0);
  const [fields, setFields] = useState<Readonly<Record<string, FieldEntry>>>({});
  const registerField = useCallback((name: string, label: string, focus?: () => void) => {
    setFields((current) =>
      current[name]?.label === label && current[name].focus === focus
        ? current
        : { ...current, [name]: { label, focus } },
    );
  }, []);
  const context = useMemo(() => ({ submitted, registerField }), [submitted, registerField]);

  const fieldItems: SummaryItem[] = submitted
    ? Object.entries(form.getErrors() as Record<string, string | undefined>)
        .filter((entry): entry is [string, string] => Boolean(entry[1]))
        .map(([name, message]) => ({
          name,
          label: fields[name]?.label,
          focus: fields[name]?.focus,
          message,
        }))
    : [];
  const items: SummaryItem[] = [...serverSummary.map((message) => ({ message })), ...fieldItems];
  const pending = form.meta.isSubmitting;

  async function handleSubmit() {
    // Trava síncrona: dois toques antes do re-render não enviam duas vezes.
    if (sending.current) return;
    sending.current = true;
    setSubmitted(true);
    setServerSummary([]);
    const result = await store.write.submit(async (values) => {
      const mapping = await onSubmit(values);
      // Falha do servidor (não é erro de campo) também vira toast.
      if (mapping && Object.keys(mapping.fieldErrors).length === 0 && mapping.summary[0]) {
        toast.error(mapping.summary[0]);
      }
      if (!mapping && successMessage) toast.success(successMessage);
      if (mapping) {
        const paths = Object.keys(mapping.fieldErrors);
        if (paths.length > 0) {
          store.write.setServerErrors(mapping.fieldErrors);
          // O binding nativo do Bit Form só expõe `meta.error` em campo tocado, e enviar sem sair
          // do campo não gera blur: sem isso o 422 ficaria só no resumo.
          store.write.markFieldsTouched(paths);
        }
        setServerSummary(mapping.summary);
      }
    });
    sending.current = false;
    if (result.status === 'failed') {
      toast.error('Algo falhou do nosso lado. Tente novamente.');
      setServerSummary([
        'Algo falhou do nosso lado. Os dados preenchidos continuam aqui; tente novamente.',
      ]);
    }
    setSummaryKey((key) => key + 1);
  }

  return (
    <FormUiContext.Provider value={context}>
      <View style={styles.form}>
        <ErrorSummary items={items} focusKey={summaryKey} />
        {children}
        {hideSubmit ? null : (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: pending, busy: pending }}
            accessibilityLabel={pending ? pendingLabel : submitLabel}
            disabled={pending}
            onPress={() => void handleSubmit()}
            style={({ pressed }) => [styles.submit, pressed ? styles.submitPressed : null]}
          >
            {pending ? <ActivityIndicator color={theme.color.inverse} /> : null}
            <Text style={styles.submitText}>{pending ? pendingLabel : submitLabel}</Text>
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
  submitText: {
    fontFamily: fonts.bodySemibold,
    fontSize: theme.fontSize.md.size,
    color: theme.color.inverse,
  },
});
