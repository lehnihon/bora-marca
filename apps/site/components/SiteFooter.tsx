import { webLink } from '../lib/site-config';

export function SiteFooter() {
  return (
    <footer className="border-t border-border-subtle bg-canvas">
      <div className="mx-auto grid max-w-site gap-8 px-4 py-12 sm:px-6 md:grid-cols-[2fr_1fr_1fr]">
        <div className="max-w-prose">
          <p className="font-brand text-xl font-semibold">Bora Marca</p>
          <p className="mt-2 text-ink-secondary">
            Serviços e produtos locais, começando por Socorro-SP. Pagamento sempre combinado
            diretamente com quem faz. Fotos ilustrativas.
          </p>
        </div>
        <nav aria-label="Rodapé — produto">
          <h2 className="font-body text-sm font-bold tracking-wide text-ink-secondary uppercase">
            Produto
          </h2>
          <ul className="mt-3 space-y-1">
            <li>
              <a className="link-soft inline-flex min-h-11 items-center" href={webLink('/')}>
                Encontrar profissionais
              </a>
            </li>
            <li>
              <a
                className="link-soft inline-flex min-h-11 items-center"
                href={webLink('/business')}
              >
                Divulgar meu negócio
              </a>
            </li>
            <li>
              <a className="link-soft inline-flex min-h-11 items-center" href={webLink('/sign-in')}>
                Entrar
              </a>
            </li>
          </ul>
        </nav>
        <nav aria-label="Rodapé — nesta página">
          <h2 className="font-body text-sm font-bold tracking-wide text-ink-secondary uppercase">
            Nesta página
          </h2>
          <ul className="mt-3 space-y-1">
            <li>
              <a className="link-soft inline-flex min-h-11 items-center" href="#como-funciona">
                Como funciona
              </a>
            </li>
            <li>
              <a className="link-soft inline-flex min-h-11 items-center" href="#pagamento">
                Pagamento direto
              </a>
            </li>
            <li>
              <a
                className="link-soft inline-flex min-h-11 items-center"
                href="#perguntas-frequentes"
              >
                Perguntas frequentes
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
