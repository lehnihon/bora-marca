'use client';

import { Combobox } from '@base-ui/react/combobox';
import { useBitField } from '@lehnihon/bit-form/react';

import { cn } from '../../lib/cn';
import { FieldShell, controlClass } from './FieldShell';
import { fieldId } from './form-context';
import { CheckIcon, ChevronDownIcon } from './icons';
import { labelOf, type FieldOption } from './options';

export interface ComboboxFieldProps {
  readonly name: string;
  readonly label: string;
  readonly options: readonly FieldOption[];
  readonly description?: string;
  readonly optional?: boolean;
  readonly placeholder?: string;
  readonly emptyText?: string;
}

/** Lista longa com busca por texto (Base UI Combobox). O valor guardado é o `value` da opção. */
export function ComboboxField({
  name,
  label,
  options,
  description,
  optional,
  placeholder,
  emptyText = 'Nenhuma opção encontrada.',
}: ComboboxFieldProps) {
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
      <Combobox.Root
        items={options.map((option) => option.value)}
        value={value}
        itemToStringLabel={(item: string) => labelOf(options, item)}
        onValueChange={(next: string | null) => {
          field.setValue(next ?? '');
        }}
        onOpenChange={(open) => {
          if (!open) field.setBlur();
        }}
      >
        <div className="relative">
          <Combobox.Input
            id={fieldId(name)}
            placeholder={placeholder}
            aria-required={!optional}
            className={cn(controlClass, 'pr-11')}
          />
          <Combobox.Trigger
            aria-label={`Mostrar opções de ${label}`}
            className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-secondary"
          >
            <ChevronDownIcon />
          </Combobox.Trigger>
        </div>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={4} className="z-50 outline-none">
            <Combobox.Popup className="max-h-[min(var(--available-height),20rem)] w-[var(--anchor-width)] overflow-y-auto rounded-md border border-border-subtle bg-raised p-1 shadow-overlay">
              <Combobox.Empty className="px-3 py-2 text-ink-secondary">{emptyText}</Combobox.Empty>
              <Combobox.List>
                {(item: string) => (
                  <Combobox.Item
                    key={item}
                    value={item}
                    className="flex min-h-11 cursor-default items-center gap-2 rounded-sm px-3 text-ink outline-none select-none data-[highlighted]:bg-subtle"
                  >
                    <Combobox.ItemIndicator className="text-brand-primary">
                      <CheckIcon className="size-4" />
                    </Combobox.ItemIndicator>
                    {labelOf(options, item)}
                  </Combobox.Item>
                )}
              </Combobox.List>
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </FieldShell>
  );
}
