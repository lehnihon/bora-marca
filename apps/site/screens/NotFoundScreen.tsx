import { ButtonLink } from '../components/ButtonLink';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';

export function NotFoundScreen() {
  return (
    <>
      <SiteHeader />
      <main id="conteudo" className="mx-auto max-w-site px-4 py-24 sm:px-6">
        <h1 className="max-w-[18ch] text-4xl">Esta página não existe</h1>
        <p className="mt-4 max-w-prose text-lg text-ink-secondary">
          O endereço pode ter mudado ou estar incompleto. Volte para a página inicial para conhecer
          o Bora Marca.
        </p>
        <div className="mt-8">
          <ButtonLink href="/">Ir para a página inicial</ButtonLink>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
