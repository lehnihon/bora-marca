import { TextField, type TextFieldProps } from './TextField';

type MaskedProps = Omit<TextFieldProps, 'keyboardType' | 'multiline' | 'secureTextEntry'>;

/**
 * Campos mascarados: a máscara é configuração do store (`fields[name].mask = formMasks.x`), como
 * no web; aqui só teclado, autocompletar e o formato explicado na descrição.
 */
export function PhoneField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      keyboardType="phone-pad"
      autoComplete={props.autoComplete ?? 'tel'}
      textContentType={props.textContentType ?? 'telephoneNumber'}
      placeholder={props.placeholder ?? '(19) 99999-9999'}
      description={description ?? 'Com DDD, só números. Exemplo: (19) 99999-9999.'}
    />
  );
}

export function CepField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      keyboardType="number-pad"
      autoComplete={props.autoComplete ?? 'postal-code'}
      textContentType={props.textContentType ?? 'postalCode'}
      placeholder={props.placeholder ?? '13960-000'}
      description={description ?? 'Oito números. Exemplo: 13960-000.'}
    />
  );
}

export function MoneyField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      keyboardType="decimal-pad"
      placeholder={props.placeholder ?? 'R$ 0,00'}
      description={description ?? 'Valor em reais. Exemplo: R$ 45,00.'}
    />
  );
}

export function NumberField(props: MaskedProps) {
  return <TextField {...props} keyboardType="number-pad" />;
}

export function DateField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      keyboardType="number-pad"
      placeholder={props.placeholder ?? 'DD/MM/AAAA'}
      description={description ?? 'Dia, mês e ano. Exemplo: 15/12/2026.'}
    />
  );
}

export function TimeField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      keyboardType="number-pad"
      placeholder={props.placeholder ?? 'HH:MM'}
      description={description ?? 'Formato 24 horas. Exemplo: 22:00.'}
    />
  );
}

export function TextareaField(props: Omit<TextFieldProps, 'multiline' | 'secureTextEntry'>) {
  return <TextField {...props} multiline />;
}
