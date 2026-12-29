'use client';

import { Checkbox } from '@base-ui/react/checkbox';
import { Field } from '@base-ui/react/field';
import { Fieldset } from '@base-ui/react/fieldset';
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@base-ui/react/radio-group';
import { Switch } from '@base-ui/react/switch';
import { type ReactNode, useEffect } from 'react';
import { useBitField } from '@lehnihon/bit-form/react';

import { fieldId, useFormUi } from './form-context';
import { CheckIcon } from './icons';
import type { FieldOption } from './options';

function FieldErrorText({ message }: { readonly message: string | undefined }) {
  if (!message) return null;
  return <p className="text-sm font-semibold text-error">{message}</p>;
}

function useVisibleError(name: string, label: string, error: string | undefined, touched: boolean) {
  const { submitted, registerLabel } = useFormUi();
  useEffect(() => {
    registerLabel(name, label);
  }, [name, label, registerLabel]);
  return error && (touched || submitted) ? error : undefined;
}

export interface RadioGroupFieldProps {
  readonly name: string;
  readonly label: string;
  readonly options: readonly FieldOption[];
  readonly description?: string;
  /** `chips`: opções lado a lado como botões, para dias e horários. */
  readonly variant?: 'list' | 'chips';
  /** Enfeite antes do texto da opção; o rótulo continua sendo o texto. */
  readonly renderAdornment?: (value: string) => ReactNode;
}

/** Escolha única visível (fieldset + legend), navegável por setas. */
export function RadioGroupField({
  name,
  label,
  options,
  description,
  variant = 'list',
  renderAdornment,
}: RadioGroupFieldProps) {
  const chips = variant === 'chips';
  const field = useBitField(name);
  const error = useVisibleError(name, label, field.meta.error, field.meta.touched);
  const value = typeof field.value === 'string' ? field.value : '';
  return (
    <Field.Root name={name} invalid={Boolean(error)}>
      <Fieldset.Root
        render={
          <RadioGroup
            id={fieldId(name)}
            value={value}
            onValueChange={(next) => {
              field.setValue(next);
              field.setBlur();
            }}
          />
        }
        className={chips ? 'flex flex-row flex-wrap gap-2' : 'flex flex-col gap-2'}
      >
        <Fieldset.Legend className="w-full font-semibold text-ink">{label}</Fieldset.Legend>
        {description ? <p className="text-sm text-ink-secondary">{description}</p> : null}
        {options.map((option) => (
          <Field.Item key={option.value}>
            {chips ? (
              <Field.Label className="flex cursor-pointer">
                <Radio.Root
                  value={option.value}
                  className="flex min-h-11 min-w-20 items-center justify-center rounded-md border border-border-subtle bg-raised px-3 font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[checked]:border-brand-primary data-[checked]:bg-brand-primary data-[checked]:text-inverse"
                >
                  {option.label}
                </Radio.Root>
              </Field.Label>
            ) : (
              <Field.Label className="flex min-h-11 cursor-pointer items-center gap-3">
                <Radio.Root
                  value={option.value}
                  className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-border-strong bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[checked]:border-brand-primary"
                >
                  <Radio.Indicator className="size-3 rounded-full bg-brand-primary" />
                </Radio.Root>
                {renderAdornment ? (
                  <span aria-hidden="true">{renderAdornment(option.value)}</span>
                ) : null}
                {option.label}
              </Field.Label>
            )}
          </Field.Item>
        ))}
        <FieldErrorText message={error} />
      </Fieldset.Root>
    </Field.Root>
  );
}

export interface ToggleFieldProps {
  readonly name: string;
  readonly label: string;
  readonly description?: string;
}

/** Caixa de seleção para aceite ou opção independente. */
export function CheckboxField({ name, label, description }: ToggleFieldProps) {
  const field = useBitField(name);
  const error = useVisibleError(name, label, field.meta.error, field.meta.touched);
  return (
    <Field.Root name={name} invalid={Boolean(error)} className="flex flex-col gap-1.5">
      <Field.Label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-ink">
        <Checkbox.Root
          id={fieldId(name)}
          checked={field.value === true}
          onCheckedChange={(checked) => {
            field.setValue(checked);
            field.setBlur();
          }}
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-sm border-2 border-border-strong bg-raised text-inverse focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[checked]:border-brand-primary data-[checked]:bg-brand-primary"
        >
          <Checkbox.Indicator>
            <CheckIcon className="size-4" />
          </Checkbox.Indicator>
        </Checkbox.Root>
        <span>{label}</span>
      </Field.Label>
      {description ? (
        <Field.Description className="pl-9 text-sm text-ink-secondary">
          {description}
        </Field.Description>
      ) : null}
      <FieldErrorText message={error} />
    </Field.Root>
  );
}

/** Liga/desliga com efeito imediato no valor do formulário; o estado também vem em texto. */
export function SwitchField({ name, label, description }: ToggleFieldProps) {
  const field = useBitField(name);
  const error = useVisibleError(name, label, field.meta.error, field.meta.touched);
  const checked = field.value === true;
  return (
    <Field.Root name={name} invalid={Boolean(error)} className="flex flex-col gap-1.5">
      <Field.Label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-ink">
        <span>{label}</span>
        <span className="flex items-center gap-3">
          <span aria-hidden="true" className="text-sm text-ink-secondary">
            {checked ? 'Ligado' : 'Desligado'}
          </span>
          <Switch.Root
            id={fieldId(name)}
            checked={checked}
            onCheckedChange={(next) => {
              field.setValue(next);
              field.setBlur();
            }}
            className="relative flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-border-strong bg-subtle p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[checked]:border-brand-primary data-[checked]:bg-brand-primary"
          >
            <Switch.Thumb className="size-5 rounded-full bg-raised shadow-lift transition-transform duration-fast data-[checked]:translate-x-5 motion-reduce:transition-none" />
          </Switch.Root>
        </span>
      </Field.Label>
      {description ? (
        <Field.Description className="text-sm text-ink-secondary">{description}</Field.Description>
      ) : null}
      <FieldErrorText message={error} />
    </Field.Root>
  );
}
