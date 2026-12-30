import { createContext, type RefObject, useContext, type ComponentRef } from 'react';
import type { View } from 'react-native';

export interface FieldTarget {
  readonly view: RefObject<ComponentRef<typeof View> | null>;
  /** Só onde focar não abre nada (campo de texto). */
  readonly focus?: (() => void) | undefined;
}

export interface FormUiContextValue {
  /** Houve tentativa de envio: erros aparecem mesmo sem o campo ter sido tocado. */
  readonly submitted: boolean;
  /** Registra o campo na tela, para rolar até o primeiro errado; devolve a remoção. */
  readonly registerField: (name: string, target: FieldTarget) => () => void;
}

export const FormUiContext = createContext<FormUiContextValue | null>(null);

export function useFormUi(): FormUiContextValue {
  const value = useContext(FormUiContext);
  if (!value) throw new Error('Campos do kit precisam estar dentro de <Form>.');
  return value;
}
