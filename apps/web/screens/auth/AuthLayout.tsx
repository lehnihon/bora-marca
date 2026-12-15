import type { ReactNode } from 'react';

import { PageHeading } from '../../components/PageHeading';

/** Coluna de formulário com medida de leitura: no desktop não estica campos de ponta a ponta. */
export function AuthLayout({
  title,
  lead,
  children,
}: {
  readonly title: string;
  readonly lead?: string;
  readonly children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <PageHeading id="auth-title" title={title} lead={lead} />
      {children}
    </div>
  );
}
