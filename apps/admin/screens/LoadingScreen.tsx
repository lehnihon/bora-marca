/** Carregamento com texto anunciado; esqueleto sem animação com reduced motion. */
export function LoadingScreen({ label }: { readonly label: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-3 p-6">
      <p className="font-semibold text-ink-secondary">{label}</p>
      <div aria-hidden="true" className="flex max-w-3xl flex-col gap-2">
        <div className="h-8 w-1/2 animate-pulse rounded-sm bg-subtle motion-reduce:animate-none" />
        <div className="h-11 w-full animate-pulse rounded-sm bg-subtle motion-reduce:animate-none" />
        <div className="h-11 w-full animate-pulse rounded-sm bg-subtle motion-reduce:animate-none" />
      </div>
    </div>
  );
}
