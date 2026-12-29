import Link from 'next/link';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';
import { ViewerLocation } from '../../components/ViewerLocation';
import type { SearchData } from '../../lib/api/search';
import { categoryOptions } from '../../lib/category-options';
import { cn } from '../../lib/cn';
import { neighborhoodFilterEnabled } from '../../lib/features';
import { BusinessList } from './BusinessList';
import { SearchFilters } from './SearchFilters';
import { searchHref, type SearchParams } from './search-params';

const linkClass =
  'inline-flex min-h-11 items-center rounded-sm font-semibold text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus';

export function SearchScreen({
  data,
  favorites = [],
  params,
  located = false,
}: {
  readonly located?: boolean;
  readonly data: Exclude<SearchData, { status: 'unavailable' }>;
  readonly favorites?: readonly string[];
  readonly params: SearchParams;
}) {
  if (data.status === 'no_city') {
    return (
      <div className="flex flex-col gap-6">
        <PageHeading title="Buscar profissionais" bell />
        <Notice tone="info" title="Ainda não há cidade ativa">
          A busca abre quando a primeira cidade for ativada.
        </Notice>
      </div>
    );
  }
  const { city, cities, results } = data;
  const neighborhoods = [...data.neighborhoods].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR'),
  );
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <PageHeading id="search-title" title="Buscar" bell />
        {cities.length > 1 ? (
          <nav aria-label="Cidade">
            <ul className="flex flex-wrap gap-x-4">
              {cities.map((item) => (
                <li key={item.id}>
                  <Link
                    href={searchHref({ city: item.slug })}
                    aria-current={item.id === city.id ? 'true' : undefined}
                    className={cn(linkClass, item.id === city.id && 'text-ink no-underline')}
                  >
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </div>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start">
        <div>
          <SearchFilters
            key={searchHref({ ...params, city: city.slug, cursor: undefined })}
            city={city.slug}
            q={params.q}
            category={data.status === 'ok' ? params.category : undefined}
            neighborhood={
              neighborhoodFilterEnabled && data.status === 'ok' ? params.neighborhood : undefined
            }
            offer={params.offer}
            price={params.price}
            categoryOptions={categoryOptions(data.categories)}
            neighborhoodOptions={neighborhoods.map((item) => ({
              value: item.slug,
              label: item.name,
            }))}
          />
        </div>
        <section aria-labelledby="results-title" className="flex min-w-0 flex-col gap-4">
          <h2 id="results-title" className="font-brand text-xl font-semibold text-ink">
            Profissionais
          </h2>
          <ViewerLocation city={city.slug} active={located} />
          {results?.items.some((item) => item.professional) ? (
            <p className="text-sm text-ink-secondary">
              “Destaque” é um benefício do plano Profissional Plus, com mais peso na ordem. Não é
              verificação.
            </p>
          ) : null}
          {data.status === 'invalid_filter' || !results ? (
            <Notice tone="warning" title="Esse filtro não existe mais">
              <Link href={searchHref({})} className={linkClass}>
                Começar uma nova busca
              </Link>
            </Notice>
          ) : results.items.length === 0 ? (
            <Notice tone="info" title="Ninguém encontrado com esses filtros">
              <Link href={searchHref({ city: city.slug })} className={linkClass}>
                Limpar filtros
              </Link>
            </Notice>
          ) : (
            <BusinessList items={results.items} favorites={favorites} />
          )}
          <div className="flex flex-wrap gap-x-6">
            {params.cursor ? (
              <Link href={searchHref({ ...params, cursor: undefined })} className={linkClass}>
                Voltar ao início da lista
              </Link>
            ) : null}
            {results?.page.nextCursor ? (
              <Link
                href={searchHref({ ...params, cursor: results.page.nextCursor })}
                className={linkClass}
              >
                Ver mais resultados
              </Link>
            ) : null}
          </div>
          {neighborhoodFilterEnabled && neighborhoods.length > 0 ? (
            <p className="text-sm text-ink-secondary">
              Bairros:{' '}
              <a
                href="https://www.openstreetmap.org/copyright"
                className="text-brand-primary font-semibold"
              >
                © colaboradores do OpenStreetMap
              </a>
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
}
