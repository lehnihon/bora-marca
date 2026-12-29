'use client';

import { Select } from '@base-ui/react/select';
import { useBitField } from '@lehnihon/bit-form/react';

import { cn } from '../../lib/cn';
import { RadioGroupField } from './ChoiceFields';
import { FieldShell, controlClass } from './FieldShell';
import { fieldId } from './form-context';
import { CheckIcon, ChevronDownIcon } from './icons';
import type { FieldOption } from './options';

export interface SelectFieldProps {
  readonly name: string;
  readonly label: string;
  readonly options: readonly FieldOption[];
  readonly description?: string;
  readonly optional?: boolean;
  readonly placeholder?: string;
}

/** Até esta quantidade as opções aparecem todas, como rádio. */
const RADIO_MAX = 3;

/** Lista fechada de opções (Base UI Select): teclado, leitor de tela e foco gerenciados. */
export function SelectField(props: SelectFieldProps) {
  const count = props.options.length;
  if (count === 0 || count > RADIO_MAX) return <ListSelect {...props} />;
  return (
    <RadioGroupField
      name={props.name}
      label={props.label}
      options={props.options}
      {...(props.description ? { description: props.description } : {})}
    />
  );
}

function ListSelect({
  name,
  label,
  options,
  description,
  optional,
  placeholder = 'Selecione',
}: SelectFieldProps) {
  const field = useBitField(name);
  const value = typeof field.value === 'string' && field.value ? field.value : null;
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      optional={optional}
      error={field.meta.error}
      touched={field.meta.touched}
    >
      <Select.Root
        items={options.map((option) => ({ value: option.value, label: option.label }))}
        value={value}
        onValueChange={(next) => {
          field.setValue(next ?? '');
        }}
        onOpenChange={(open) => {
          if (!open) field.setBlur();
        }}
      >
        {/* O valor quebra linha em vez de truncar: rótulos longos em PT-BR seguem legíveis em 320px. */}
        <Select.Trigger
          id={fieldId(name)}
          aria-required={!optional}
          className={cn(controlClass, 'flex items-center justify-between gap-2 text-left')}
        >
          <Select.Value
            className="min-w-0 flex-1 break-words data-[placeholder]:text-ink-secondary"
            placeholder={placeholder}
          />
          <Select.Icon>
            <ChevronDownIcon />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner sideOffset={4} className="z-50 outline-none">
            <Select.Popup className="max-h-[min(var(--available-height),20rem)] min-w-[var(--anchor-width)] overflow-y-auto rounded-md border border-border-subtle bg-raised p-1 shadow-overlay">
              <Select.List>
                {options.map((option) => (
                  <Select.Item
                    key={option.value}
                    value={option.value}
                    className="flex min-h-11 cursor-default items-center gap-2 rounded-sm px-3 text-ink outline-none select-none data-[highlighted]:bg-subtle"
                  >
                    <Select.ItemIndicator className="text-brand-primary">
                      <CheckIcon className="size-4" />
                    </Select.ItemIndicator>
                    <Select.ItemText>{option.label}</Select.ItemText>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </FieldShell>
  );
}
