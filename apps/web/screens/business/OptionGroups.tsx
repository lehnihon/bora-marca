'use client';

import { useBitArray } from '@lehnihon/bit-form/react';

import { CheckboxField, MoneyField, TextField } from '../../components/form';
import {
  emptyGroup,
  emptyOption,
  MAX_GROUPS,
  MAX_OPTIONS,
  type OptionGroupsValues,
} from './option-groups-form';

const button =
  'inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

function Options({ group }: { readonly group: number }) {
  const path = `optionGroups.${String(group)}.options`;
  const options = useBitArray<{ optionGroups: OptionGroupsValues }>(
    path as `optionGroups.${number}.options`,
  );
  return (
    <div className="flex flex-col gap-4">
      {options.fields.map((item, index) => {
        const name = `${path}.${String(index)}`;
        const label = `Opção ${String(index + 1)}`;
        return (
          <div key={item.key} className="flex flex-col gap-2 border-l-2 border-border-subtle pl-3">
            <TextField name={`${name}.name`} label={`${label}: nome`} />
            <MoneyField
              name={`${name}.additionalPrice`}
              label={`${label}: acréscimo`}
              optional
              description="Deixe vazio quando não muda o preço."
            />
            <CheckboxField name={`${name}.available`} label={`${label} disponível`} />
            {options.length > 1 ? (
              <button
                type="button"
                className={button}
                onClick={() => {
                  options.remove(index);
                }}
              >
                Remover opção {index + 1}
              </button>
            ) : null}
          </div>
        );
      })}
      {options.length < MAX_OPTIONS ? (
        <button
          type="button"
          className={button}
          onClick={() => {
            options.append(emptyOption());
          }}
        >
          Adicionar opção
        </button>
      ) : null}
    </div>
  );
}

/** Variações do produto (tamanho, sabor): grupos de opções, todos opcionais. */
export function OptionGroups() {
  const groups = useBitArray<{ optionGroups: OptionGroupsValues }>('optionGroups');
  return (
    <div className="flex flex-col gap-4">
      {groups.fields.map((item, index) => (
        <fieldset key={item.key} className="flex flex-col gap-3 border-t border-border-subtle pt-3">
          <legend className="font-semibold text-ink">Grupo de opções {index + 1}</legend>
          <TextField
            name={`optionGroups.${String(index)}.name`}
            label="O que o cliente escolhe"
            placeholder="Tamanho"
          />
          <CheckboxField
            name={`optionGroups.${String(index)}.required`}
            label="A escolha é obrigatória"
          />
          <CheckboxField
            name={`optionGroups.${String(index)}.multiple`}
            label="Pode escolher mais de uma"
          />
          <Options group={index} />
          <button
            type="button"
            className={button}
            onClick={() => {
              groups.remove(index);
            }}
          >
            Remover grupo {index + 1}
          </button>
        </fieldset>
      ))}
      {groups.length < MAX_GROUPS ? (
        <button
          type="button"
          className={button}
          onClick={() => {
            groups.append(emptyGroup());
          }}
        >
          Adicionar variação (tamanho, sabor…)
        </button>
      ) : null}
    </div>
  );
}
