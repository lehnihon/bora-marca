import type {
  Appointment,
  BusinessSummary,
  FavoriteBusiness,
  ServiceCategory,
} from '@bora-marca/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';

import { AlertBell } from '../components/AlertBell';
import { BusinessMark } from '../components/BusinessMark';
import { ButtonLink } from '../components/ButtonLink';
import { CategoryTiles } from '../components/CategoryTiles';
import { LogoReverse } from '../components/LogoReverse';
import { PlusIcon } from '../components/icons';
import { RecentAlerts } from '../components/RecentAlerts';
import { ViewerLocation } from '../components/ViewerLocation';
import type { loadHomePromotions } from '../lib/api/promotions';
import { neighborhoodFilterEnabled } from '../lib/features';
import { routes } from '../lib/navigation';
import { formatDay, formatTime } from './appointments/labels';
import { ProfessionalSearch } from './home/ProfessionalSearch';
import { PromotionBanner } from './home/PromotionBanner';
import { NeighborhoodFilter } from './promotions/NeighborhoodFilter';
import { BusinessList } from './search/BusinessList';

export interface MemberHome {
  readonly next: Appointment | null;
  readonly favorites: readonly FavoriteBusiness[];
  readonly categories: readonly ServiceCategory[];
  readonly professionals: readonly BusinessSummary[];
  readonly businesses: readonly BusinessSummary[];
  /** Cidade em que o bairro é procurado; `null` sem cidade ativa. */
  readonly citySlug: string | null;
  /** A pessoa já informou de onde está. */
  readonly located: boolean;
}

function Block({
  id,
  title,
  more,
  children,
}: {
  readonly id: string;
  readonly title: string;
  readonly more?: { readonly href: string; readonly label: string };
  readonly children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="font-brand text-xl font-semibold text-ink">
          {title}
        </h2>
        {more ? (
          <Link href={more.href} className="inline-flex min-h-11 items-center font-semibold">
            {more.label}
          </Link>
        ) : null}
      </div>
      {children}
    </section>
  );
}

function NextAppointment({ item }: { readonly item: Appointment }) {
  return (
    <section
      aria-label="Seu próximo horário"
      className="flex items-center justify-between gap-3 rounded-lg border border-l-4 border-border-subtle border-l-brand-accent bg-raised p-4"
    >
      <div className="min-w-0">
        <p className="text-sm text-ink-secondary">Seu próximo horário</p>
        <p className="font-brand text-xl font-semibold text-ink">
          {formatDay(item.startsAt, item.timezone)}, {formatTime(item.startsAt, item.timezone)}
        </p>
        <p className="break-words">
          {item.itemName} · {item.businessName}
        </p>
      </div>
      <ButtonLink href={`${routes.appointments}/${item.id}`}>Detalhes</ButtonLink>
    </section>
  );
}

function Favorites({ items }: { readonly items: readonly FavoriteBusiness[] }) {
  return (
    <ul className="flex gap-4 overflow-x-auto pb-1">
      {items.map((item) => (
        <li key={item.businessId} className="w-20 shrink-0">
          <Link
            href={`/profiles/${item.slug}`}
            className="flex flex-col items-center gap-1 text-center text-sm font-semibold text-ink"
          >
            <BusinessMark name={item.name} url={item.logoUrl} className="size-16 rounded-lg" />
            <span className="line-clamp-2 break-words">{item.name}</span>
          </Link>
        </li>
      ))}
      <li className="w-20 shrink-0">
        <Link
          href={routes.search}
          className="flex flex-col items-center gap-1 text-center text-sm font-semibold text-ink"
        >
          <span className="flex size-16 items-center justify-center rounded-lg border-2 border-dashed border-border-subtle text-ink-secondary">
            <PlusIcon />
          </span>
          Adicionar
        </Link>
      </li>
    </ul>
  );
}

/** Início do web app: marcar rápido, o que vem a seguir, favoritos e a vitrine de promoções. */
export function HomeScreen({
  promotions,
  member = null,
}: {
  readonly promotions: Awaited<ReturnType<typeof loadHomePromotions>>;
  /** `null` para visitante, que vê só a apresentação e as promoções. */
  readonly member?: MemberHome | null;
}) {
  return (
    <div className="flex flex-col gap-8">
      <div className="-mx-4 -mt-6 flex flex-col gap-4 rounded-b-2xl bg-brand-primary p-5 sm:-mx-6 md:mx-0 md:mt-0 md:rounded-lg md:p-8">
        <div className="flex items-center justify-between gap-3 md:hidden">
          <LogoReverse />
          <AlertBell inverse />
        </div>
        <h1 className="font-brand text-2xl font-semibold text-inverse sm:text-3xl">
          Ache quem faz, perto de você.
        </h1>
        {member ? (
          <div className="rounded-md bg-raised p-3">
            <ProfessionalSearch professionals={member.professionals} />
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:flex-row">
            <ButtonLink href={routes.signUp} variant="secondary">
              Criar conta
            </ButtonLink>
            <ButtonLink href={routes.signIn} variant="secondary">
              Já tenho conta
            </ButtonLink>
          </div>
        )}
      </div>
      {member ? <RecentAlerts /> : null}
      {member?.next ? <NextAppointment item={member.next} /> : null}
      {member ? (
        <Block
          id="favorites-title"
          title="Favoritos"
          more={{ href: '/account/favorites', label: 'Ver todos' }}
        >
          <Favorites items={member.favorites} />
        </Block>
      ) : null}
      <Block id="promotions-title" title="Promoções">
        {promotions.status === 'ok' && promotions.cities.length > 1 ? (
          <nav aria-label="Cidade das promoções">
            <ul className="flex flex-wrap gap-x-4">
              {promotions.cities.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/?cidade=${item.slug}`}
                    aria-current={promotions.city?.id === item.id ? 'true' : undefined}
                    className="inline-flex min-h-11 items-center font-semibold text-ink"
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
        {neighborhoodFilterEnabled &&
        promotions.status === 'ok' &&
        promotions.city &&
        promotions.neighborhoods.length > 0 ? (
          <NeighborhoodFilter
            key={`${promotions.city.slug}:${promotions.neighborhood?.slug ?? ''}`}
            citySlug={promotions.city.slug}
            current={promotions.neighborhood?.slug ?? null}
            neighborhoods={promotions.neighborhoods}
          />
        ) : null}
        {promotions.status === 'unavailable' ? (
          <p>Não foi possível carregar as promoções agora. Tente de novo em instantes.</p>
        ) : promotions.promotions.length === 0 ? (
          <p className="text-ink-secondary">Nenhuma promoção no ar neste momento.</p>
        ) : (
          <PromotionBanner items={promotions.promotions} />
        )}
      </Block>
      {member && member.categories.length > 0 ? (
        <Block
          id="categories-title"
          title="Categorias"
          more={{ href: routes.search, label: 'Ver tudo' }}
        >
          <CategoryTiles
            items={member.categories
              .filter((item) => item.parentSlug !== null)
              .map((item) => ({
                key: item.slug,
                label: item.name,
                href: `${routes.search}?category=${item.slug}`,
              }))}
          />
        </Block>
      ) : null}
      {member ? (
        <Block
          id="businesses-title"
          title="Profissionais"
          more={{ href: routes.search, label: 'Ver tudo' }}
        >
          {member.citySlug ? (
            <ViewerLocation city={member.citySlug} active={member.located} />
          ) : null}
          {member.businesses.length === 0 ? (
            <p className="text-ink-secondary">
              Os profissionais aparecem aqui conforme forem cadastrados.
            </p>
          ) : (
            <BusinessList
              items={member.businesses}
              favorites={member.favorites.map((item) => item.businessId)}
            />
          )}
        </Block>
      ) : null}
    </div>
  );
}
