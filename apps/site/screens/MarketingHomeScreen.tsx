import { BookingDemo } from '../components/BookingDemo';
import { ButtonLink } from '../components/ButtonLink';
import { CheckIcon } from '../components/CheckIcon';
import { PlusIcon } from '../components/PlusIcon';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import {
  directPayment,
  faq,
  flows,
  forBusinesses,
  hero,
  hiringModes,
  trust,
} from '../lib/home-content';
import { siteConfig, webLink } from '../lib/site-config';

const container = 'mx-auto max-w-site px-4 sm:px-6';
const sectionTitle = 'text-3xl sm:text-4xl max-w-[18ch]';

/** Homepage institucional (FR-SITE-001–006). Server Component puro: nenhum JavaScript de cliente. */
export function MarketingHomeScreen() {
  const { appStoreUrl, playStoreUrl } = siteConfig;

  return (
    <>
      <SiteHeader />
      <main id="conteudo" tabIndex={-1} className="focus:outline-none">
        {/* Hero assimétrico 7/5 */}
        <section aria-labelledby="hero-title" className={`${container} py-12 sm:py-16 lg:py-24`}>
          <div className="grid items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-semibold text-brand-primary">Em {hero.city}</p>
              <h1
                id="hero-title"
                className="mt-3 max-w-[14ch] text-4xl sm:text-5xl lg:text-display"
              >
                {hero.title}
              </h1>
              <p className="mt-6 max-w-prose text-lg text-ink-secondary">{hero.lead}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href={webLink('/')}>Encontrar profissionais</ButtonLink>
                <ButtonLink href={webLink('/business')} variant="secondary">
                  {forBusinesses.cta}
                </ButtonLink>
              </div>
            </div>
            <div className="lg:col-span-5 lg:pt-16">
              <BookingDemo />
            </div>
          </div>
        </section>

        {/* Descoberta local: formas de contratação */}
        <section
          aria-labelledby="descoberta-title"
          className="border-y border-border-subtle bg-subtle py-16 lg:py-20"
        >
          <div className={container}>
            <h2 id="descoberta-title" className={sectionTitle}>
              O que dá para encontrar perto de você
            </h2>
            <p className="mt-4 max-w-prose text-ink-secondary">
              Cada tipo de trabalho tem o seu jeito de contratar. Em {hero.city}, você encontra:
            </p>
            <ul className="mt-10 divide-y divide-border-subtle border-y border-border-subtle">
              {hiringModes.map((mode) => (
                <li key={mode.id} className="grid gap-2 py-6 md:grid-cols-12 md:gap-8">
                  <div className="md:col-span-4">
                    <h3 className="text-xl">{mode.title}</h3>
                    <p className="mt-1 text-sm font-semibold text-brand-primary">{mode.action}</p>
                  </div>
                  <div className="md:col-span-8">
                    <p className="font-semibold">{mode.examples}</p>
                    <p className="mt-1 max-w-prose text-ink-secondary">{mode.summary}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Como funciona: três sequências distintas */}
        <section
          id="como-funciona"
          aria-labelledby="como-funciona-title"
          className={`${container} py-16 lg:py-24`}
        >
          <h2 id="como-funciona-title" className={sectionTitle}>
            Como funciona
          </h2>
          <div className="mt-12 space-y-16">
            {flows.map((flow, index) => (
              <article
                key={flow.id}
                aria-labelledby={`${flow.id}-title`}
                className="grid gap-6 lg:grid-cols-12"
              >
                <div className="lg:col-span-4">
                  <p className="font-brand text-5xl font-semibold text-brand-primary tabular-nums">
                    {String(index + 1).padStart(2, '0')}
                  </p>
                  <h3 id={`${flow.id}-title`} className="mt-2 text-2xl">
                    {flow.title}
                  </h3>
                </div>
                <div className="lg:col-span-8">
                  <ol className="space-y-4">
                    {flow.steps.map((step, stepIndex) => (
                      <li key={step} className="flex gap-4">
                        <span
                          aria-hidden="true"
                          className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border-strong font-bold tabular-nums"
                        >
                          {stepIndex + 1}
                        </span>
                        <span className="pt-1">{step}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="mt-6 border-l-2 border-brand-primary pl-4 text-ink-secondary">
                    {flow.note}
                  </p>
                </div>
              </article>
            ))}
          </div>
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
                  className="inline-flex min-h-11 items-center justify-center rounded-sm bg-canvas px-5 py-2.5 font-semibold text-brand-primary no-underline hover:bg-raised hover:text-ink focus-visible:outline-inverse"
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
                <a href={webLink('/')} className="font-semibold">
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
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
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
