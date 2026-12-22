'use client';

import { Field } from '@base-ui/react/field';
import { useEffect, type ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { useFormUi } from './form-context';

export interface FieldShellProps {
  readonly name: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly optional?: boolean | undefined;
  readonly error: string | undefined;
  readonly touched: boolean;
  readonly children: ReactNode;
  readonly className?: string | undefined;
  /** O nome continua para leitor de tela quando o desenho usa só o texto de exemplo. */
  readonly labelHidden?: boolean | undefined;
}

/**
 * Estrutura comum do kit: label sempre visível, "opcional" explícito, descrição do formato
 * antes do erro e erro em texto + ícone, associados ao controle pelo Base UI Field.
 */
export function FieldShell({
  name,
  label,
  description,
  optional,
  error,
  touched,
  children,
  className,
  labelHidden,
}: FieldShellProps) {
  const { submitted, registerLabel } = useFormUi();
  useEffect(() => {
    registerLabel(name, label);
  }, [name, label, registerLabel]);
  const visibleError = error && (touched || submitted) ? error : undefined;

  return (
    <Field.Root
      name={name}
      invalid={Boolean(visibleError)}
      className={cn('flex flex-col gap-1.5', className)}
    >
      <Field.Label className={cn('font-semibold text-ink', labelHidden && 'sr-only')}>
        {label}
        {optional ? <span className="font-normal text-ink-secondary"> (opcional)</span> : null}
      </Field.Label>
      {description ? (
        <Field.Description className="text-sm text-ink-secondary">{description}</Field.Description>
      ) : null}
      {children}
      <Field.Error
        match={Boolean(visibleError)}
        className="flex items-start gap-1.5 text-sm font-semibold text-error"
      >
        <ErrorIcon />
        <span>{visibleError}</span>
      </Field.Error>
    </Field.Root>
  );
}

function ErrorIcon() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className="mt-0.5 size-4 shrink-0"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.5v.01" />
    </svg>
  );
}

/** Classes do controle de texto: fundo opaco, borda forte, foco de 2px, 44px de altura. */
export const controlClass =
  'min-h-11 w-full rounded-sm border border-border-strong bg-raised px-3 py-2 text-md text-ink placeholder:text-ink-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus data-[invalid]:border-error data-[invalid]:border-2 disabled:cursor-not-allowed disabled:bg-subtle';
