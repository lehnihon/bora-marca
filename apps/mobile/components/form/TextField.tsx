import { useBitField } from '@lehnihon/bit-form/react-native';
import { useCallback, useRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputProps,
} from 'react-native';

import { theme } from '../../lib/theme';
import { Icon } from '../Icon';
import { FieldShell, accessibleName } from './FieldShell';
import { fieldStyles } from './styles';

export interface TextFieldProps {
  readonly name: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly optional?: boolean | undefined;
  readonly placeholder?: string | undefined;
  readonly keyboardType?: KeyboardTypeOptions | undefined;
  readonly autoComplete?: TextInputProps['autoComplete'];
  readonly textContentType?: TextInputProps['textContentType'];
  readonly secureTextEntry?: boolean | undefined;
  readonly autoCapitalize?: TextInputProps['autoCapitalize'];
  readonly multiline?: boolean | undefined;
  readonly maxLength?: number | undefined;
  readonly editable?: boolean | undefined;
}

/** Campo de texto ligado ao Bit Form (`useBitField` nativo: valor exibido já mascarado). */
export function TextField({
  name,
  label,
  description,
  optional,
  placeholder,
  keyboardType,
  autoComplete,
  textContentType,
  secureTextEntry,
  autoCapitalize,
  multiline,
  maxLength,
  editable,
}: TextFieldProps) {
  const field = useBitField(name);
  const ref = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  const focus = useCallback(() => ref.current?.focus(), []);
  return (
    <FieldShell
      name={name}
      label={label}
      description={description}
      optional={optional}
      error={field.meta.error}
      touched={field.meta.touched}
      focus={focus}
    >
      {({ visibleError, hint }) => (
        <View>
          <TextInput
            ref={ref}
            testID={`field-${name}`}
            value={field.displayValue}
            onChangeText={field.onChangeText}
            onFocus={() => {
              setFocused(true);
            }}
            onBlur={() => {
              setFocused(false);
              field.onBlur();
            }}
            accessibilityLabel={accessibleName(label, optional)}
            accessibilityHint={hint}
            placeholder={placeholder}
            placeholderTextColor={theme.color.inkSecondary}
            keyboardType={keyboardType}
            autoComplete={autoComplete}
            textContentType={textContentType}
            secureTextEntry={secureTextEntry && !shown}
            autoCapitalize={autoCapitalize ?? (secureTextEntry ? 'none' : 'sentences')}
            autoCorrect={!secureTextEntry && keyboardType === undefined}
            multiline={multiline}
            maxLength={maxLength}
            editable={editable}
            style={[
              fieldStyles.control,
              multiline ? fieldStyles.multiline : null,
              focused ? fieldStyles.controlFocused : null,
              visibleError ? fieldStyles.controlInvalid : null,
              secureTextEntry ? fieldStyles.secure : null,
            ]}
          />
          {secureTextEntry ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={shown ? 'Ocultar senha' : 'Mostrar senha'}
              onPress={() => {
                setShown(!shown);
              }}
              style={fieldStyles.reveal}
            >
              <Icon
                name={shown ? 'eye-off-outline' : 'eye-outline'}
                color={theme.color.inkSecondary}
              />
            </Pressable>
          ) : null}
        </View>
      )}
    </FieldShell>
  );
}
