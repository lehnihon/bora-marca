'use client';

import { TextField, type TextFieldProps } from './TextField';

type MaskedProps = Omit<TextFieldProps, 'mask' | 'type' | 'inputMode'>;

/** Telefone BR com DDD; o valor guardado são os dígitos (E.164 no DTO). */
export function PhoneField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      mask="phone"
      inputMode="tel"
      autoComplete={props.autoComplete ?? 'tel-national'}
      placeholder={props.placeholder ?? '(19) 99999-9999'}
      description={description ?? 'Com DDD, só números. Exemplo: (19) 99999-9999.'}
    />
  );
}

/** CEP; o valor guardado são os 8 dígitos. */
export function CepField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      mask="cep"
      inputMode="numeric"
      autoComplete={props.autoComplete ?? 'postal-code'}
      placeholder={props.placeholder ?? '13960-000'}
      description={description ?? 'Oito números. Exemplo: 13960-000.'}
    />
  );
}

/** Valor em reais; o DTO converte para centavos com moeda explícita. */
export function MoneyField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      mask="money"
      inputMode="decimal"
      placeholder={props.placeholder ?? 'R$ 0,00'}
      description={description ?? 'Valor em reais. Exemplo: R$ 45,00.'}
    />
  );
}

/** Número inteiro (quantidade). */
export function NumberField({ description, ...props }: MaskedProps) {
  return <TextField {...props} mask="integer" inputMode="numeric" description={description} />;
}

/** Data `DD/MM/AAAA`, digitável por teclado; o DTO converte para ISO. */
export function DateField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      mask="date"
      inputMode="numeric"
      placeholder={props.placeholder ?? 'DD/MM/AAAA'}
      description={description ?? 'Dia, mês e ano. Exemplo: 15/12/2026.'}
    />
  );
}

/** Hora `HH:MM` em 24 horas. */
export function TimeField({ description, ...props }: MaskedProps) {
  return (
    <TextField
      {...props}
      mask="time"
      inputMode="numeric"
      placeholder={props.placeholder ?? 'HH:MM'}
      description={description ?? 'Formato 24 horas. Exemplo: 22:00.'}
    />
  );
}
