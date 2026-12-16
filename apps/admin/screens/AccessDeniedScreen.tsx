import { SignOutButton } from '../components/SignOutButton';

/** Conta autenticada sem papel administrativo: nada do backoffice é exibido. */
export function AccessDeniedScreen({ email }: { readonly email: string }) {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 py-10"
    >
      <h1 className="font-brand text-2xl font-bold text-ink">Acesso restrito à equipe</h1>
      <p className="text-ink-secondary">
        A conta <strong className="break-all text-ink">{email}</strong> não tem papel
        administrativo. Se você faz parte da equipe, peça a liberação a uma pessoa com papel de
        administração.
      </p>
      <div>
        <SignOutButton />
      </div>
    </main>
  );
}
