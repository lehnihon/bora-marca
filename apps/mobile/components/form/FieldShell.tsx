import { type ComponentRef, useEffect, useRef, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { theme } from '../../lib/theme';
import { Icon } from '../Icon';

import { useFormUi } from './form-context';
import { fieldStyles } from './styles';

export interface FieldShellProps {
  readonly name: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly optional?: boolean | undefined;
  /** O controle já mostra o rótulo (checkbox): sem título, e a descrição vai abaixo dele. */
  readonly inlineLabel?: boolean | undefined;
  /** O nome segue para o leitor de tela quando o desenho usa só o texto de exemplo. */
  readonly labelHidden?: boolean | undefined;
  readonly error: string | undefined;
  readonly touched: boolean;
  readonly focus?: (() => void) | undefined;
  readonly children: (state: {
    visibleError: string | undefined;
    hint: string | undefined;
  }) => ReactNode;
}

/**
 * Estrutura comum: rótulo sempre visível, "(opcional)", descrição antes do erro e erro em texto
 * com prefixo "Erro:" (não só cor). O leitor de tela recebe descrição + erro como `accessibilityHint`.
 */
export function FieldShell({
  name,
  label,
  description,
  optional,
  inlineLabel,
  labelHidden,
  error,
  touched,
  focus,
  children,
}: FieldShellProps) {
  const { submitted, registerField } = useFormUi();
  const view = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => registerField(name, { view, focus }), [name, focus, registerField]);
  const visibleError = error && (touched || submitted) ? error : undefined;
  const hint = [visibleError ? `Erro: ${visibleError}` : undefined, description]
    .filter(Boolean)
    .join('. ');
  const help = description ? (
    <Text
      style={fieldStyles.description}
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      {description}
    </Text>
  ) : null;
  return (
    <View ref={view} style={fieldStyles.field} collapsable={false}>
      {inlineLabel || labelHidden ? null : (
        <Text style={fieldStyles.label} accessibilityElementsHidden importantForAccessibility="no">
          {label}
          {optional ? <Text style={fieldStyles.optional}> (opcional)</Text> : null}
        </Text>
      )}
      {inlineLabel ? null : help}
      {children({ visibleError, hint: hint || undefined })}
      {inlineLabel ? help : null}
      {visibleError ? (
        <View style={fieldStyles.errorRow}>
          <Icon name="alert-circle-outline" size={18} color={theme.color.error} />
          <Text
            style={fieldStyles.error}
            accessibilityElementsHidden
            importantForAccessibility="no"
          >
            Erro: {visibleError}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

export function accessibleName(label: string, optional?: boolean): string {
  return optional ? `${label}, opcional` : label;
}
