import { CheckIcon } from './CheckIcon';

const slots = ['09:00', '10:30', '14:30', '16:00'] as const;
const selected = '14:30';

/**
 * Mockup estático da reserva, feito com os mesmos tokens das telas. É conteúdo de demonstração
 * identificado como tal: não representa oferta, preço ou disponibilidade publicados.
 */
export function BookingDemo() {
  return (
    <figure className="w-full max-w-sm">
      <div
        aria-hidden="true"
        className="rounded-md border border-border-subtle bg-raised p-5 sm:p-6"
      >
        <p className="text-sm font-semibold text-ink-secondary">Serviço</p>
        <p className="mt-1 font-brand text-2xl font-semibold">Corte</p>
        <p className="mt-1 text-ink-secondary tabular-nums">45 min · R$ 45</p>

        <p className="mt-6 text-sm font-semibold text-ink-secondary">Sexta-feira</p>
        <ul className="mt-2 grid grid-cols-4 gap-2">
          {slots.map((slot) => (
            <li
              key={slot}
              className={
                slot === selected
                  ? 'rounded-sm border-2 border-brand-primary bg-subtle py-2 text-center font-bold text-brand-primary tabular-nums'
                  : 'rounded-sm border border-border-strong py-2 text-center tabular-nums'
              }
            >
              {slot}
            </li>
          ))}
        </ul>

        <p className="mt-6 flex items-center gap-2 rounded-sm bg-success-surface px-3 py-2 font-semibold text-success">
          <CheckIcon />
          Agendamento confirmado para sexta-feira, às 14h30
        </p>
      </div>
      <figcaption className="mt-3 text-sm text-ink-secondary">
        Exemplo ilustrativo de reserva: corte de 45 minutos por R$ 45, horário das 14h30 escolhido e
        agendamento confirmado na hora. Não é uma oferta publicada.
      </figcaption>
    </figure>
  );
}
