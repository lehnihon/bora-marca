import Link from 'next/link';

import { routes } from '../lib/navigation';

export function NotFoundScreen() {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 py-10"
    >
      <h1 className="font-brand text-2xl font-bold text-ink">Página não encontrada</h1>
      <p className="text-ink-secondary">Este endereço não existe no backoffice.</p>
      <Link href={routes.overview} className="font-semibold">
        Ir para a visão geral
      </Link>
    </main>
  );
}
