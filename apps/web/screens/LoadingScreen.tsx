/** Estado de carregamento com texto anunciado; o esqueleto não anima com reduced motion. */
export function LoadingScreen({ label }: { readonly label: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <p className="font-semibold text-ink-secondary">{label}</p>
      <div aria-hidden="true" className="flex max-w-xl flex-col gap-3">
        <div className="h-8 w-2/3 animate-pulse rounded-sm bg-subtle motion-reduce:animate-none" />
        <div className="h-11 w-full animate-pulse rounded-sm bg-subtle motion-reduce:animate-none" />
        <div className="h-11 w-full animate-pulse rounded-sm bg-subtle motion-reduce:animate-none" />
      </div>
    </div>
  );
}
