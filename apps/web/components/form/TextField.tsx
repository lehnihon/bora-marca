'use client';

import { Field } from '@base-ui/react/field';
import { useBitField, useBitStore } from '@lehnihon/bit-form/react';
import type { HTMLInputAutoCompleteAttribute } from 'react';

import { FieldShell, controlClass } from './FieldShell';
import { fieldId } from './form-context';
import { formMasks, type FormMaskName } from './masks';

export interface TextFieldProps {
  readonly name: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly optional?: boolean | undefined;
  readonly type?: 'text' | 'email' | 'password' | 'search' | 'url';
  readonly autoComplete?: HTMLInputAutoCompleteAttribute | undefined;
  readonly inputMode?:
    'text' | 'numeric' | 'decimal' | 'tel' | 'email' | 'search' | 'url' | undefined;
  readonly placeholder?: string | undefined;
  readonly disabled?: boolean | undefined;
  /** Máscara do kit esperada na configuração do store (`fields[name].mask`). */
  readonly mask?: FormMaskName | undefined;
  readonly className?: string | undefined;
}

/** Campo de texto ligado ao Bit Form. Base dos campos mascarados do kit. */
export function TextField({
  name,
  label,
  description,
  optional,
  type = 'text',
  autoComplete,
  inputMode,
  placeholder,
  disabled,
  mask,
  className,
}: TextFieldProps) {
  const field = useBitField(name);
  const store = useBitStore();
  if (mask && store.feature.resolveMask(name) !== formMasks[mask]) {
    // Máscara é configuração do store; o kit só confere para não exibir texto sem formatação.
    throw new Error(`O campo "${name}" exige fields["${name}"].mask = formMasks.${mask}.`);
  }
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      optional={optional}
      error={field.meta.error}
      touched={field.meta.touched}
      className={className}
    >
      <Field.Control
        id={fieldId(name)}
        type={type}
        value={field.displayValue}
        onChange={field.onChange}
        onBlur={field.onBlur}
        autoComplete={autoComplete}
        inputMode={inputMode}
        placeholder={placeholder}
        disabled={disabled}
        aria-required={!optional}
        className={controlClass}
      />
    </FieldShell>
  );
}
