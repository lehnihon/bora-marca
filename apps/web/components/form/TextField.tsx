'use client';

import { Field } from '@base-ui/react/field';
import { useBitField, useBitStore } from '@lehnihon/bit-form/react';
import { type HTMLInputAutoCompleteAttribute, useState } from 'react';

import { FieldShell, controlClass } from './FieldShell';
import { fieldId } from './form-context';
import { EyeIcon, EyeOffIcon } from './icons';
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
  const [shown, setShown] = useState(false);
  const password = type === 'password';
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
      <div className="relative">
        <Field.Control
          id={fieldId(name)}
          type={password && shown ? 'text' : type}
          value={field.displayValue}
          onChange={field.onChange}
          onBlur={field.onBlur}
          autoComplete={autoComplete}
          inputMode={inputMode}
          placeholder={placeholder}
          disabled={disabled}
          aria-required={!optional}
          className={password ? `${controlClass} pr-12` : controlClass}
        />
        {password ? (
          <button
            type="button"
            aria-label={shown ? 'Ocultar senha' : 'Mostrar senha'}
            disabled={disabled}
            onClick={() => {
              setShown(!shown);
            }}
            className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-sm text-ink-secondary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus"
          >
            {shown ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        ) : null}
      </div>
    </FieldShell>
  );
}
