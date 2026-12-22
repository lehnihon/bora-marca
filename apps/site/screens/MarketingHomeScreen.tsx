import Image from 'next/image';

import { ButtonLink } from '../components/ButtonLink';
import { CheckIcon } from '../components/CheckIcon';
import { PlusIcon } from '../components/PlusIcon';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import {
  categories,
  directPayment,
  faq,
  forBusinesses,
  hero,
  searchCity,
  searchSuggestions,
  services,
  trust,
} from '../lib/home-content';
import { categoryPhotos, servicePhotos } from '../lib/photos';
import { siteConfig, webLink } from '../lib/site-config';

const container = 'mx-auto max-w-site px-4 sm:px-6';
const sectionTitle = 'text-3xl sm:text-4xl max-w-[18ch]';
const searchLink = (term: string) =>
  webLink(`/search?city=${searchCity}&q=${encodeURIComponent(term)}`);

/** Homepage institucional (FR-SITE-001–006). Server Component puro: nenhum JavaScript de cliente. */
export function MarketingHomeScreen() {
  const { appStoreUrl, playStoreUrl } = siteConfig;

  return (
    <>
      <SiteHeader overHero />
      <main id="conteudo" tabIndex={-1} className="focus:outline-none">
        {/* Busca primeiro: o topo fica sob o header transparente */}
        <section
          aria-labelledby="hero-title"
          className="bg-action-primary px-4 pt-32 pb-28 text-center text-inverse sm:px-6 lg:pt-40"
        >
          <h1 id="hero-title" className="mx-auto max-w-[18ch] text-4xl sm:text-5xl lg:text-display">
            {hero.title}
          </h1>
          <p className="mt-4 text-lg">{hero.lead}</p>
          <form
            role="search"
            method="get"
            action={webLink('/search')}
            className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-md bg-raised p-2 text-left sm:flex-row sm:items-end"
          >
            <input type="hidden" name="city" value={searchCity} />
            <label className="flex-1 px-3 pt-1 text-sm font-semibold text-ink-secondary">
              {hero.searchLabel}
              <input
                type="search"
                name="q"
                required
                minLength={2}
                maxLength={80}
                placeholder="Ex.: corte de cabelo"
                className="block min-h-11 w-full bg-transparent text-md text-ink"
              />
            </label>
            <button
              type="submit"
              className="press min-h-12 cursor-pointer rounded-sm bg-action-accent px-6 font-bold text-ink hover:bg-subtle"
            >
              Buscar
            </button>
          </form>
          <p className="mt-3 text-sm">{hero.searchHint}</p>
          <ul
            aria-label="Buscas sugeridas"
            className="mx-auto mt-4 flex max-w-3xl flex-wrap justify-center gap-x-5"
          >
            {searchSuggestions.map((term) => (
              <li key={term}>
                <a
                  href={searchLink(term)}
                  className="link-soft inline-flex min-h-11 items-center font-semibold text-inverse focus-visible:outline-inverse"
                >
                  {term}
                </a>
              </li>
            ))}
          </ul>
        </section>

        {/* Categorias com foto, sobrepostas ao topo */}
        <section aria-label="Categorias" className={`${container} -mt-16`}>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <li key={category.id}>
                <a
                  href={searchLink(category.query)}
                  className="block overflow-hidden rounded-md border border-border-subtle zoom lift bg-raised font-bold text-ink hover:text-brand-primary"
                >
                  <Image
                    src={categoryPhotos[category.id].src}
                    alt={categoryPhotos[category.id].alt}
                    sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw"
                    className="h-48 w-full object-cover"
                  />
                  <span className="block px-4 py-3">{category.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section
          id="como-funciona"
          aria-labelledby="como-funciona-title"
          className={`${container} py-16 lg:py-24`}
        >
          <h2 id="como-funciona-title" className={sectionTitle}>
            Como funciona
          </h2>
          <p className="mt-4 max-w-prose text-lg text-ink-secondary">
            São três coisas diferentes. Use a que combina com o que você precisa.
          </p>
          <ul className="mt-10 grid gap-10 lg:grid-cols-3 lg:gap-6">
            {services.map((service) => (
              <li key={service.id} className="flex flex-col">
                <div className="zoom overflow-hidden rounded-md">
                  <Image
                    src={servicePhotos[service.id].src}
                    alt={servicePhotos[service.id].alt}
                    sizes="(min-width: 1024px) 380px, 100vw"
                    className="h-56 w-full object-cover"
                  />
                </div>
                <h3 className="mt-5 text-2xl">{service.title}</h3>
                <p className="mt-2 font-semibold">{service.examples}</p>
                <ul className="mt-4 space-y-3 text-ink-secondary">
                  {service.points.map((point) => (
                    <li key={point} className="flex gap-3">
                      <CheckIcon className="mt-1 size-4 shrink-0 text-brand-primary" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-ink-secondary">{service.note}</p>
                <p className="mt-auto pt-5">
                  <a href={webLink('/')} className="link-arrow font-semibold">
                    {service.action}
                  </a>
                </p>
              </li>
            ))}
          </ul>
        </section>

        {/* Para profissionais e negócios */}
        <section
          id="para-negocios"
          aria-labelledby="para-negocios-title"
          className="bg-action-primary py-16 text-inverse lg:py-24"
        >
          <div className={`${container} grid gap-10 lg:grid-cols-12`}>
            <div className="lg:col-span-5">
              <h2 id="para-negocios-title" className={sectionTitle}>
                {forBusinesses.title}
              </h2>
              <p className="mt-4 max-w-prose text-lg">{forBusinesses.lead}</p>
              <div className="mt-8">
                <a
                  href={webLink('/business')}
                  className="inline-flex min-h-11 items-center justify-center rounded-sm bg-canvas px-5 py-2.5 font-semibold text-brand-primary no-underline press hover:bg-raised hover:text-ink focus-visible:outline-inverse"
                >
                  {forBusinesses.cta}
                </a>
              </div>
            </div>
            <ul className="space-y-4 lg:col-span-7">
              {forBusinesses.points.map((point) => (
                <li key={point} className="flex gap-3 border-t border-inverse/40 pt-4">
                  <CheckIcon className="mt-0.5 size-5 shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Confiança */}
        <section aria-labelledby="confianca-title" className={`${container} py-16 lg:py-24`}>
          <h2 id="confianca-title" className={sectionTitle}>
            {trust.title}
          </h2>
          <dl className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {trust.points.map((point) => (
              <div key={point.title} className="border-t border-border-strong pt-4">
                <dt className="font-brand text-xl font-semibold">{point.title}</dt>
                <dd className="mt-2 max-w-prose text-ink-secondary">{point.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Pagamento direto */}
        <section
          id="pagamento"
          aria-labelledby="pagamento-title"
          className="border-y border-border-subtle bg-subtle py-16"
        >
          <div className={`${container} grid gap-6 lg:grid-cols-12`}>
            <h2 id="pagamento-title" className={`${sectionTitle} lg:col-span-5`}>
              {directPayment.title}
            </h2>
            <div className="max-w-prose lg:col-span-7">
              <p className="text-lg">{directPayment.text}</p>
              <p className="mt-4 font-semibold">{directPayment.note}</p>
            </div>
          </div>
        </section>

        {/* Aplicativo */}
        <section aria-labelledby="aplicativo-title" className={`${container} py-16 lg:py-24`}>
          <div className="grid gap-6 lg:grid-cols-12">
            <h2 id="aplicativo-title" className={`${sectionTitle} lg:col-span-5`}>
              No celular ou no computador
            </h2>
            <div className="max-w-prose lg:col-span-7">
              <p className="text-lg">
                As mesmas jornadas — buscar, agendar, pedir orçamento, fazer pedidos e acompanhar
                cada etapa — estão no aplicativo para Android e iPhone e na versão web, com a mesma
                conta.
              </p>
              {appStoreUrl || playStoreUrl ? (
                <ul className="mt-6 flex flex-col gap-3 sm:flex-row">
                  {playStoreUrl ? (
                    <li>
                      <ButtonLink href={playStoreUrl.toString()} variant="secondary">
                        Baixar para Android
                      </ButtonLink>
                    </li>
                  ) : null}
                  {appStoreUrl ? (
                    <li>
                      <ButtonLink href={appStoreUrl.toString()} variant="secondary">
                        Baixar para iPhone
                      </ButtonLink>
                    </li>
                  ) : null}
                </ul>
              ) : (
                <p className="mt-4 text-ink-secondary">
                  Os links das lojas serão publicados aqui quando o aplicativo estiver disponível.
                  Enquanto isso, use a versão web.
                </p>
              )}
              <p className="mt-6">
                <a href={webLink('/')} className="link-arrow font-semibold">
                  Abrir a versão web
                </a>
              </p>
            </div>
          </div>
        </section>

        {/* FAQ com <details> nativo: acessível e sem JavaScript */}
        <section
          id="perguntas-frequentes"
          aria-labelledby="faq-title"
          className="border-t border-border-subtle py-16 lg:py-24"
        >
          <div className={`${container} grid gap-8 lg:grid-cols-12`}>
            <h2 id="faq-title" className={`${sectionTitle} lg:col-span-4`}>
              Perguntas frequentes
            </h2>
            <div className="divide-y divide-border-subtle border-y border-border-subtle lg:col-span-8">
              {faq.map((item) => (
                <details key={item.question} className="group">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-4 font-semibold hover:text-brand-primary [&::-webkit-details-marker]:hidden">
                    <h3 className="font-body text-lg font-semibold">{item.question}</h3>
                    <PlusIcon className="size-6 shrink-0 text-brand-primary group-open:rotate-45 motion-safe:transition-transform motion-safe:duration-base" />
                  </summary>
                  <p className="max-w-prose pb-5 text-ink-secondary">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
