import { createContext, useContext } from 'react';

export interface FormUiContextValue {
  /** Houve tentativa de envio: erros aparecem mesmo sem o campo ter sido tocado. */
  readonly submitted: boolean;
  /** Registra rótulo e alvo de foco do campo para o resumo de erros. */
  readonly registerField: (name: string, label: string, focus?: () => void) => void;
}

export const FormUiContext = createContext<FormUiContextValue | null>(null);

export function useFormUi(): FormUiContextValue {
  const value = useContext(FormUiContext);
  if (!value) throw new Error('Campos do kit precisam estar dentro de <Form>.');
  return value;
}
