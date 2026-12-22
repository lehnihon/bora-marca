import Link from 'next/link';

import { ButtonLink } from '../components/ButtonLink';
import { Notice } from '../components/Notice';
import { PageHeading } from '../components/PageHeading';
import type { loadHomePromotions } from '../lib/api/promotions';
import { neighborhoodFilterEnabled } from '../lib/features';
import { routes } from '../lib/navigation';
import { PromotionCard } from './promotions/PromotionCard';
import { NeighborhoodFilter } from './promotions/NeighborhoodFilter';

/** Início do web app: busca e a vitrine de promoções, que trata negócios pagos e gratuitos igual. */
export function HomeScreen({
  promotions,
}: {
  readonly promotions: Awaited<ReturnType<typeof loadHomePromotions>>;
}) {
  return (
    <div className="flex flex-col gap-8">
      <PageHeading
        title="Encontre quem atende perto de você"
        lead="Busque profissionais e negócios por serviço e horário disponível, e combine o atendimento direto com quem você escolher."
      />
      <Notice tone="info" title="A primeira cidade está em preparação">
        Crie sua conta para buscar. Os profissionais aparecem conforme forem cadastrados.
      </Notice>
      <div className="flex flex-col gap-3 sm:flex-row">
        <ButtonLink href={routes.search}>Buscar profissionais</ButtonLink>
        <ButtonLink href={routes.signUp} variant="secondary">
          Criar conta
        </ButtonLink>
        <ButtonLink href={routes.signIn} variant="secondary">
          Já tenho conta
        </ButtonLink>
      </div>
      <section aria-labelledby="promotions-title" className="flex flex-col gap-2">
        <h2 id="promotions-title" className="font-brand text-xl font-semibold text-ink">
          Promoções perto de você
        </h2>
        {promotions.status === 'ok' && promotions.cities.length > 1 ? (
          <nav aria-label="Cidade das promoções">
            <ul className="flex flex-wrap gap-x-4">
              {promotions.cities.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/?cidade=${item.slug}`}
                    aria-current={promotions.city?.id === item.id ? 'true' : undefined}
                    className="inline-flex min-h-11 items-center font-semibold text-ink underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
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
          <ul className="divide-y divide-border-subtle border-y border-border-subtle">
            {promotions.promotions.map((item) => (
              <PromotionCard key={item.id} promotion={item} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
