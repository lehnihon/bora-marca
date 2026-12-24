import { Bone, Skeleton, type SkeletonShape } from '../components/Skeleton';

/**
 * Carregamento de uma rota: o título real quando ele não depende de dados, e o esqueleto no formato
 * do conteúdo, com o texto anunciado.
 */
export function LoadingScreen({
  label,
  title,
  shape,
}: {
  readonly label: string;
  readonly title?: string;
  readonly shape?: SkeletonShape | undefined;
}) {
  const bare = shape === 'home' || shape === 'account' || shape === 'profile';
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-4">
      <p className="sr-only">{label}</p>
      {title ? (
        <h1 className="font-brand text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
      ) : bare ? null : (
        <Bone className="h-8 w-48" />
      )}
      <Skeleton shape={shape} />
    </div>
  );
}
