import Link from 'next/link';

import { recordShortcutOpened } from '../../lib/api/events';

import type { PostAcceptContact } from './contact';

const link =
  'inline-flex min-h-11 w-fit items-center font-semibold text-brand-primary underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

/** Atalho de WhatsApp depois do aceite. Abrir não confirma envio nem altera o pedido. */
export function PostAcceptLink({
  contact,
  requestId,
}: {
  readonly contact: PostAcceptContact | null;
  readonly requestId: string;
}) {
  if (!contact) return null;
  return (
    <section aria-labelledby="contact-title" className="flex flex-col gap-2">
      <h2 id="contact-title" className="font-brand text-lg font-semibold text-ink">
        Combinar o atendimento
      </h2>
      <p className="text-ink-secondary">
        A conversa acontece no WhatsApp, fora da Bora Marca. Abrir o atalho não confirma envio nem
        muda o pedido.
      </p>
      {contact.kind === 'business' ? (
        <Link
          href={`/profiles/${contact.businessSlug}/contact`}
          className={link}
          onClick={() => {
            recordShortcutOpened('service_request', requestId);
          }}
        >
          Falar com {contact.businessName} no WhatsApp
        </Link>
      ) : (
        <a
          href={contact.url}
          target="_blank"
          rel="noreferrer"
          className={link}
          onClick={() => {
            recordShortcutOpened('service_request', requestId);
          }}
        >
          Falar com {contact.customerName} no WhatsApp
        </a>
      )}
    </section>
  );
}
