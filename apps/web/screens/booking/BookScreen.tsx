import type { BusinessSummary, DayAvailability } from '@bora-marca/contracts';
import Link from 'next/link';

import { HIGHLIGHT_STRIPE, HighlightMark, HighlightTags } from '../../components/Highlights';
import { CategoryTiles } from '../../components/CategoryTiles';
import { PageHeading } from '../../components/PageHeading';
import { Step } from '../../components/Step';
import { stepBackClass } from '../../components/step-back-class';
import { dayLabel } from '../../lib/calendar';
import { cn } from '../../lib/cn';
import { formatPrice } from '../../lib/price';
import { ProfessionalSearch } from '../home/ProfessionalSearch';
import { type BookParams, bookHref } from './book-params';
import { CategoryCalendar } from './CategoryCalendar';

/** Só as categorias sem filhas, pelo último nome do caminho ("Reformas > Elétrica"). */
function leaves(options: readonly { value: string; label: string }[]) {
  return options
    .filter((item) => !options.some((other) => other.label.startsWith(`${item.label} › `)))
    .map((item) => ({ value: item.value, name: item.label.split(' › ').at(-1) ?? item.label }));
}

const chip =
  'flex min-h-11 min-w-20 items-center justify-center rounded-md border px-3 text-center font-semibold hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

function Chips({
  label,
  items,
}: {
  readonly label: string;
  readonly items: readonly { key: string; label: string; href: string; current: boolean }[];
}) {
  return (
    <ul aria-label={label} className="grid grid-cols-4 gap-2 md:grid-cols-8">
      {items.map((item) => (
        <li key={item.key}>
          <Link
            href={item.href}
            scroll={false}
            aria-current={item.current ? 'true' : undefined}
            className={cn(
              chip,
              item.current
                ? 'border-brand-primary bg-brand-primary text-inverse'
                : 'border-border-subtle bg-raised text-ink hover:bg-subtle',
            )}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** A linha inteira segue a marcação. */
function Row({
  name,
  url,
  detail,
  href,
  professional = false,
  medal = null,
}: {
  readonly professional?: boolean;
  readonly medal?: BusinessSummary['medal'];
  readonly name: string;
  readonly url: string | null;
  readonly detail: string;
  readonly href: string;
}) {
  return (
    <li className={cn('border-b border-border-subtle', professional && HIGHLIGHT_STRIPE)}>
      <Link
        href={href}
        className="flex items-center gap-3 py-3 text-ink hover:bg-subtle hover:no-underline focus-visible:outline-2 focus-visible:outline-focus"
      >
        <HighlightMark name={name} url={url} medal={medal} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words">{name}</span>
          <HighlightTags professional={professional} medal={medal} />
          <span className="block text-sm break-words text-ink-secondary">{detail}</span>
        </span>
      </Link>
    </li>
  );
}

/** Categoria, dia, horário e quem está livre nele, uma etapa por vez. */
function ByTime({
  params,
  categories,
  citySlug,
  today,
  availability,
}: {
  readonly params: BookParams;
  readonly categories: readonly { value: string; label: string }[];
  readonly citySlug: string;
  readonly today: string;
  readonly availability: readonly DayAvailability[] | null;
}) {
  const { category, date, time } = params;
  const step = !category ? 1 : !date ? 2 : !time ? 3 : 4;
  const hour = (local: string) => local.slice(11, 16);
  const hours = [
    ...new Set((availability ?? []).flatMap((item) => item.slots.map((s) => hour(s.localStart)))),
  ].sort();
  const free = (availability ?? []).filter((item) =>
    item.slots.some((slot) => hour(slot.localStart) === time),
  );
  const tiles = leaves(categories);
  const summary = [
    tiles.find((item) => item.value === category)?.name,
    date ? dayLabel(date) : null,
    time,
  ].filter((item): item is string => Boolean(item));
  const previous =
    step === 4 ? bookHref({ category, date }) : step === 3 ? bookHref({ category }) : bookHref({});
  return (
    <Step
      current={step}
      total={4}
      title={
        step === 1
          ? 'O que você quer marcar?'
          : step === 2
            ? 'Que dia?'
            : step === 3
              ? 'Que horário?'
              : `Quem está livre às ${time ?? ''}`
      }
      summary={summary}
      back={
        step === 1 ? null : (
          <Link
            href={previous}
            scroll={false}
            className={stepBackClass}
            aria-label="Etapa anterior"
          >
            ‹
          </Link>
        )
      }
    >
      {!category ? (
        categories.length === 0 ? (
          <p className="text-ink-secondary">Ainda não há categorias cadastradas.</p>
        ) : (
          <CategoryTiles
            label="Categoria"
            items={tiles.map((item) => ({
              key: item.value,
              label: item.name,
              href: bookHref({ category: item.value }),
            }))}
          />
        )
      ) : !date ? (
        <CategoryCalendar citySlug={citySlug} category={category} today={today} />
      ) : availability === null ? (
        <p role="alert">Não foi possível consultar os horários agora.</p>
      ) : hours.length === 0 ? (
        <p role="status">Ninguém com horário livre nesse dia. Escolha outra data.</p>
      ) : !time ? (
        <Chips
          label="Horário"
          items={hours.map((value) => ({
            key: value,
            label: value,
            href: bookHref({ category, date, time: value }),
            current: false,
          }))}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
          {free.map((item) => (
            <Row
              key={item.itemId}
              name={item.businessName}
              url={item.logoUrl}
              detail={`${item.itemName} · ${String(item.durationMinutes)} min · ${formatPrice(item)}`}
              href={`/profiles/${item.businessSlug}/book?items=${item.itemId}:1&date=${date}&time=${time}`}
            />
          ))}
        </ul>
      )}
    </Step>
  );
}

function ByProfessional({
  professionals,
  favorites,
}: {
  readonly professionals: readonly BusinessSummary[] | null;
  readonly favorites: readonly string[];
}) {
  if (!professionals) return <p role="alert">Não foi possível carregar os profissionais agora.</p>;
  const liked = (id: string) => favorites.includes(id);
  const sorted = [...professionals].sort((a, b) => Number(liked(b.id)) - Number(liked(a.id)));
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-brand text-xl font-semibold text-ink">Com quem?</h2>
      <ProfessionalSearch professionals={professionals} />
      {sorted.length === 0 ? (
        <p role="status">Nenhum profissional com agenda aberta encontrado.</p>
      ) : (
        <ul className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
          {sorted.map((item) => (
            <Row
              key={item.id}
              name={item.name}
              url={item.logoUrl}
              detail={
                liked(item.id)
                  ? 'Favorito'
                  : item.items.map((s) => s.name).join(', ') || 'Agenda aberta'
              }
              href={`/profiles/${item.slug}/book`}
              professional={item.professional}
              medal={item.medal}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export function BookScreen(props: {
  readonly params: BookParams;
  readonly categories: readonly { value: string; label: string }[];
  readonly citySlug: string;
  readonly today: string;
  readonly availability: readonly DayAvailability[] | null;
  readonly professionals: readonly BusinessSummary[] | null;
  readonly favorites: readonly string[];
}) {
  const { params } = props;
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading title="Marcar" bell />
      <nav aria-label="Como marcar">
        <ul className="grid grid-cols-2 gap-1 rounded-lg bg-subtle p-1">
          {(
            [
              ['time', 'Por horário'],
              ['pro', 'Por profissional'],
            ] as const
          ).map(([mode, label]) => (
            <li key={mode}>
              <Link
                href={bookHref({ mode })}
                aria-current={params.mode === mode ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center justify-center rounded-md text-center font-semibold hover:no-underline focus-visible:outline-2 focus-visible:outline-focus',
                  params.mode === mode ? 'bg-raised text-ink shadow-sm' : 'text-ink-secondary',
                )}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {params.mode === 'pro' ? (
        <ByProfessional professionals={props.professionals} favorites={props.favorites} />
      ) : (
        <ByTime {...props} />
      )}
    </div>
  );
}
