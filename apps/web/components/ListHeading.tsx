import Link from 'next/link';

import { PlusIcon } from './icons';
import { PageHeading } from './PageHeading';

/**
 * Título de uma listagem com a ação de adicionar: no celular ela flutua no canto de baixo; no
 * computador fica ao lado do título. A lista deixa `pb-20 md:pb-0` para o botão não cobrir nada.
 */
export function ListHeading({
  addHref,
  addLabel,
  ...heading
}: Parameters<typeof PageHeading>[0] & {
  readonly addHref?: string | undefined;
  readonly addLabel: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="min-w-0 flex-1">
        <PageHeading {...heading} />
      </div>
      {addHref ? (
        <Link
          href={addHref}
          aria-label={addLabel}
          className="fixed right-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-30 flex size-14 items-center justify-center rounded-full bg-action-primary text-inverse shadow-lg hover:bg-ink hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus md:static md:size-11 md:shrink-0 md:shadow-none"
        >
          <PlusIcon />
        </Link>
      ) : null}
    </div>
  );
}
