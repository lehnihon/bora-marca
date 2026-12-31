import type { BookingSettings } from '@bora-marca/contracts';
import Link from 'next/link';

import { Notice } from '../../components/Notice';
import { routes } from '../../lib/navigation';

const STEPS = {
  item: { label: 'Publicar um item para marcar ou pedir', path: '/items' },
  hours: { label: 'Salvar os horários', path: '/hours' },
  tool: { label: 'Ligar “Marcar horário”', path: '/tools' },
} as const;

/** O que falta para o cliente conseguir marcar; some quando está tudo pronto. */
export function BookingReadiness({
  businessId,
  missing,
}: {
  readonly businessId: string;
  readonly missing: BookingSettings['missing'];
}) {
  if (missing.length === 0) return null;
  return (
    <Notice tone="warning" title="Para receber marcações falta:">
      <ul>
        {missing.map((key) => (
          <li key={key}>
            <Link
              href={`${routes.business}/${businessId}${STEPS[key].path}`}
              className="inline-flex min-h-11 items-center font-semibold text-brand-primary"
            >
              {STEPS[key].label}
            </Link>
          </li>
        ))}
      </ul>
    </Notice>
  );
}
