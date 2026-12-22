/** Dia do mês em destaque na lista; a data completa vem no texto ao lado. */
export function DateSquare({ at, timeZone }: { readonly at: string; readonly timeZone: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-12 shrink-0 items-center justify-center rounded-md bg-subtle font-brand text-xl font-semibold text-ink"
    >
      {new Intl.DateTimeFormat('pt-BR', { day: '2-digit', timeZone }).format(new Date(at))}
    </span>
  );
}
