/** Selo do plano pago, no próprio perfil. Mostra o plano ativo; não é verificação. */
export function PlanBadge({ name }: { readonly name: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-brand-accent px-3 py-1 text-sm font-semibold text-ink">
      <span aria-hidden="true">★</span>
      {name}
    </span>
  );
}
