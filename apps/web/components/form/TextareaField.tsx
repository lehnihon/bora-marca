'use client';

import { Field } from '@base-ui/react/field';
import { useBitField } from '@lehnihon/bit-form/react';

import { cn } from '../../lib/cn';
import { FieldShell, controlClass } from './FieldShell';
import { fieldId } from './form-context';

export interface TextareaFieldProps {
  readonly name: string;
  readonly label: string;
  readonly description?: string;
  readonly optional?: boolean;
  readonly rows?: number;
  readonly maxLength?: number;
}

export function TextareaField({
  name,
  label,
  description,
  optional,
  rows = 4,
  maxLength,
}: TextareaFieldProps) {
  const field = useBitField(name);
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      optional={optional}
      error={field.meta.error}
      touched={field.meta.touched}
    >
      <Field.Control
        id={fieldId(name)}
        value={field.displayValue}
        onChange={field.onChange}
        onBlur={field.onBlur}
        aria-required={!optional}
        render={<textarea rows={rows} maxLength={maxLength} />}
        className={cn(controlClass, 'min-h-24 resize-y')}
      />
    </FieldShell>
  );
}
