import type { BusinessSummary, DayAvailability } from '@bora-marca/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { BusinessMark } from '../../components/BusinessMark';
import { CategoryTiles } from '../../components/CategoryTiles';
import { PageHeading } from '../../components/PageHeading';
import { cn } from '../../lib/cn';
import { LAUNCH_CITY } from '../../lib/navigation';
import { formatPrice } from '../../lib/price';
import { ProfessionalSearch } from '../home/ProfessionalSearch';
import { type BookParams, bookHref } from './book-params';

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

function Step({ title, children }: { readonly title: string; readonly children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-brand text-xl font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Row({
  name,
  url,
  detail,
  href,
  action,
}: {
  readonly name: string;
  readonly url: string | null;
  readonly detail: string;
  readonly href: string;
  readonly action: string;
}) {
  return (
    <li className="flex items-center gap-3 border-b border-border-subtle py-3">
      <BusinessMark name={name} url={url} />
      <div className="min-w-0 flex-1">
        <p className="font-semibold break-words text-ink">{name}</p>
        <p className="text-sm break-words text-ink-secondary">{detail}</p>
      </div>
      <Link
        href={href}
        aria-label={`${action}: ${name}`}
        className={cn(chip, 'border-border-subtle bg-raised text-ink hover:bg-subtle')}
      >
        {action}
      </Link>
    </li>
  );
}

/** Horários do dia, sem repetir, e quem está livre no escolhido. */
function ByTime({
  params,
  categories,
  days,
  availability,
}: {
  readonly params: BookParams;
  readonly categories: readonly { value: string; label: string }[];
  readonly days: readonly { value: string; label: string }[];
  readonly availability: readonly DayAvailability[] | null;
}) {
  const hour = (local: string) => local.slice(11, 16);
  const hours = [
    ...new Set((availability ?? []).flatMap((item) => item.slots.map((s) => hour(s.localStart)))),
  ].sort();
  const free = (availability ?? []).filter((item) =>
    item.slots.some((slot) => hour(slot.localStart) === params.time),
  );
  return (
    <div className="flex flex-col gap-8">
      <Step title="O que você quer marcar?">
        {categories.length === 0 ? (
          <p className="text-ink-secondary">Ainda não há categorias cadastradas.</p>
        ) : (
          <CategoryTiles
            label="Categoria"
            items={leaves(categories).map((item) => ({
              key: item.value,
              label: item.name,
              href: bookHref({ category: item.value, date: params.date }),
              current: params.category === item.value,
            }))}
          />
        )}
      </Step>
      {params.category ? (
        <Step title="Que dia e horário?">
          <ul
            aria-label="Dia"
            className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
          >
            {days.map((day) => {
              const [weekday, number] = day.label.split(' ');
              return (
                <li key={day.value}>
                  <Link
                    href={bookHref({ category: params.category, date: day.value })}
                    scroll={false}
                    aria-current={params.date === day.value ? 'true' : undefined}
                    className={cn(
                      chip,
                      'min-w-14 flex-col py-1',
                      params.date === day.value
                        ? 'border-brand-primary bg-brand-primary text-inverse'
                        : 'border-border-subtle bg-raised text-ink hover:bg-subtle',
                    )}
                  >
                    <span className="text-sm font-normal">{weekday}</span> {number}
                  </Link>
                </li>
              );
            })}
          </ul>
          {!params.date ? null : availability === null ? (
            <p role="alert">Não foi possível consultar os horários agora.</p>
          ) : hours.length === 0 ? (
            <p role="status">Ninguém com horário livre nesse dia. Escolha outra data.</p>
          ) : (
            <Chips
              label="Horário"
              items={hours.map((time) => ({
                key: time,
                label: time,
                href: bookHref({ category: params.category, date: params.date, time }),
                current: params.time === time,
              }))}
            />
          )}
        </Step>
      ) : null}
      {params.date && params.time && free.length > 0 ? (
        <Step title={`Quem está livre às ${params.time}`}>
          <ul className="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
            {free.map((item) => (
              <Row
                key={item.serviceId}
                name={item.businessName}
                url={item.logoUrl}
                detail={`${item.serviceName} · ${String(item.durationMinutes)} min · ${formatPrice(item)}`}
                href={`/profiles/${item.businessSlug}/book?service=${item.serviceId}&date=${params.date ?? ''}&time=${params.time ?? ''}`}
                action="Escolher"
              />
            ))}
          </ul>
        </Step>
      ) : null}
    </div>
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
    <Step title="Com quem?">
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
                  : item.services.map((s) => s.name).join(', ') || 'Agenda aberta'
              }
              href={`/profiles/${item.slug}/book`}
              action="Escolher"
            />
          ))}
        </ul>
      )}
    </Step>
  );
}

export function BookScreen(props: {
  readonly params: BookParams;
  readonly categories: readonly { value: string; label: string }[];
  readonly days: readonly { value: string; label: string }[];
  readonly availability: readonly DayAvailability[] | null;
  readonly professionals: readonly BusinessSummary[] | null;
  readonly favorites: readonly string[];
}) {
  const { params } = props;
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <PageHeading title="Marcar" city={LAUNCH_CITY} />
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
