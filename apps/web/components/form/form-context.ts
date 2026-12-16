'use client';

import { createContext, useContext } from 'react';

export interface FormUiContextValue {
  /** Houve tentativa de envio: erros aparecem mesmo sem o campo ter sido tocado. */
  readonly submitted: boolean;
  /** Registra o rótulo do campo para os links do resumo de erros. */
  readonly registerLabel: (name: string, label: string) => void;
}

export const FormUiContext = createContext<FormUiContextValue | null>(null);

export function useFormUi(): FormUiContextValue {
  const value = useContext(FormUiContext);
  if (!value) throw new Error('Campos do kit precisam estar dentro de <Form>.');
  return value;
}

export function fieldId(name: string): string {
  return `field-${name.replace(/[^A-Za-z0-9_-]/g, '-')}`;
}
