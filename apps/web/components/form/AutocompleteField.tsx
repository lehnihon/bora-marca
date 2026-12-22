'use client';

import { Autocomplete } from '@base-ui/react/autocomplete';
import { useBitField } from '@lehnihon/bit-form/react';

import { cn } from '../../lib/cn';
import { FieldShell, controlClass } from './FieldShell';
import { fieldId } from './form-context';
import type { FieldOption } from './options';

export interface AutocompleteFieldProps {
  readonly name: string;
  readonly label: string;
  readonly options: readonly FieldOption[];
  readonly optional?: boolean;
  readonly placeholder?: string;
  readonly labelHidden?: boolean;
}

/**
 * Busca com sugestões: a pessoa digita qualquer texto ou escolhe uma opção da lista (Base UI
 * Autocomplete). O valor guardado é o texto do campo; a tela decide se ele é uma das opções.
 */
export function AutocompleteField({
  name,
  label,
  options,
  optional,
  placeholder,
  labelHidden,
}: AutocompleteFieldProps) {
  const field = useBitField(name);
  const value = typeof field.value === 'string' ? field.value : '';
  return (
    <FieldShell
      name={name}
      label={label}
      optional={optional}
      labelHidden={labelHidden}
      error={field.meta.error}
      touched={field.meta.touched}
    >
      <Autocomplete.Root
        items={options.map((option) => option.label)}
        value={value}
        onValueChange={(next: string) => {
          field.setValue(next);
        }}
        onOpenChange={(open) => {
          if (!open) field.setBlur();
        }}
        openOnInputClick
      >
        <Autocomplete.Input
          id={fieldId(name)}
          placeholder={placeholder}
          aria-required={!optional}
          className={cn(controlClass)}
        />
        <Autocomplete.Portal>
          <Autocomplete.Positioner sideOffset={4} className="z-50 outline-none">
            <Autocomplete.Popup className="max-h-[min(var(--available-height),20rem)] w-[var(--anchor-width)] overflow-y-auto rounded-md border border-border-subtle bg-raised p-1 shadow-overlay empty:hidden">
              <Autocomplete.List>
                {(item: string) => (
                  <Autocomplete.Item
                    key={item}
                    value={item}
                    className="flex min-h-11 cursor-default items-center rounded-sm px-3 text-ink outline-none select-none data-[highlighted]:bg-subtle"
                  >
                    {item}
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </Autocomplete.Popup>
          </Autocomplete.Positioner>
        </Autocomplete.Portal>
      </Autocomplete.Root>
    </FieldShell>
  );
}
