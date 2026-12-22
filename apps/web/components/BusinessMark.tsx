import { cn } from '../lib/cn';

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toLocaleUpperCase('pt-BR'))
    .join('');

/** Imagem principal ou iniciais; decorativa, o nome vem ao lado. */
export function BusinessMark({
  name,
  url,
  className = 'size-14 rounded-md',
}: {
  readonly name: string;
  readonly url: string | null;
  readonly className?: string;
}) {
  return url ? (
    // URL assinada e curta: não passa pelo otimizador.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" className={cn('shrink-0 object-cover', className)} />
  ) : (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center bg-subtle font-brand font-semibold text-brand-primary',
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
