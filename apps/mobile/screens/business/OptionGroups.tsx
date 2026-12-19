import { useBitArray } from '@lehnihon/bit-form/react-native';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { CheckboxField, MoneyField, TextField } from '../../components/form';
import { text, theme } from '../../lib/theme';
import {
  emptyGroup,
  emptyOption,
  MAX_GROUPS,
  MAX_OPTIONS,
  type OptionGroupsValues,
} from './option-groups-form';

function Options({ group }: { readonly group: number }) {
  const path = `optionGroups.${String(group)}.options`;
  const options = useBitArray<{ optionGroups: OptionGroupsValues }>(
    path as `optionGroups.${number}.options`,
  );
  return (
    <View style={{ gap: theme.space[3] }}>
      {options.fields.map((item, index) => {
        const name = `${path}.${String(index)}`;
        const label = `Opção ${String(index + 1)}`;
        return (
          <View key={item.key} style={{ gap: theme.space[2] }}>
            <TextField name={`${name}.name`} label={`${label}: nome`} />
            <MoneyField
              name={`${name}.additionalPrice`}
              label={`${label}: acréscimo`}
              optional
              description="Deixe vazio quando não muda o preço."
            />
            <CheckboxField name={`${name}.available`} label={`${label} disponível`} />
            {options.length > 1 ? (
              <Button
                label={`Remover opção ${String(index + 1)}`}
                variant="secondary"
                onPress={() => {
                  options.remove(index);
                }}
              />
            ) : null}
          </View>
        );
      })}
      {options.length < MAX_OPTIONS ? (
        <Button
          label="Adicionar opção"
          variant="secondary"
          onPress={() => {
            options.append(emptyOption());
          }}
        />
      ) : null}
    </View>
  );
}

/** Variações do produto (tamanho, sabor): grupos de opções, todos opcionais. */
export function OptionGroups() {
  const groups = useBitArray<{ optionGroups: OptionGroupsValues }>('optionGroups');
  return (
    <View style={{ gap: theme.space[4] }}>
      {groups.fields.map((item, index) => (
        <View key={item.key} style={{ gap: theme.space[3] }}>
          <Text style={text.heading} accessibilityRole="header">
            Grupo de opções {index + 1}
          </Text>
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
          <Button
            label={`Remover grupo ${String(index + 1)}`}
            variant="secondary"
            onPress={() => {
              groups.remove(index);
            }}
          />
        </View>
      ))}
      {groups.length < MAX_GROUPS ? (
        <Button
          label="Adicionar variação (tamanho, sabor…)"
          variant="secondary"
          onPress={() => {
            groups.append(emptyGroup());
          }}
        />
      ) : null}
    </View>
  );
}
