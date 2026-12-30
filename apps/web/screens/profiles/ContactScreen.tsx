import type { WhatsappLink } from '@bora-marca/contracts';

import { PageHeading } from '../../components/PageHeading';

export function ContactScreen({ link }: { readonly link: WhatsappLink }) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeading back="/search" title={`Falar com ${link.businessName}`} />
      <p className="text-ink">
        A conversa acontece no WhatsApp. Abrir o atalho não marca, confirma nem cancela nada na Bora
        Marca.
      </p>
      <a
        href={link.url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-12 w-fit items-center rounded-md bg-action-primary px-5 font-semibold text-inverse hover:bg-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        Abrir WhatsApp
      </a>
    </div>
  );
}
