/** API indisponível: não confunde com "deslogado" nem com "sem permissão". */
export function ServiceUnavailableScreen() {
  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh max-w-xl flex-col justify-center gap-4 px-4 py-10"
    >
      <h1 className="font-brand text-2xl font-bold text-ink">
        Backoffice temporariamente indisponível
      </h1>
      <p className="text-ink-secondary">
        Não conseguimos falar com a API agora, então não é possível confirmar sua sessão nem seus
        acessos. Tente novamente em alguns minutos.
      </p>
      <div>
        <a
          href=""
          className="inline-flex min-h-11 items-center rounded-sm bg-action-primary px-4 font-semibold text-inverse no-underline hover:bg-ink"
        >
          Tentar novamente
        </a>
      </div>
    </main>
  );
}
