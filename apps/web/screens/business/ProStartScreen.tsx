import type { PointsSummary } from '@bora-marca/contracts';

import { ButtonLink } from '../../components/ButtonLink';
import { PageHeading } from '../../components/PageHeading';
import { routes } from '../../lib/navigation';
import { ProAccount } from './ProAccount';

/** Profissional sem negócio: cadastrar do zero ou assumir um perfil da lista. */
export function ProStartScreen({ level = null }: { readonly level?: PointsSummary | null }) {
  return (
    <div className="flex max-w-xl flex-col gap-8">
      <PageHeading
        title="Coloque seu negócio no Bora Marca"
        bell
        lead="Crie seu perfil ou assuma um que já está na lista. O essencial é gratuito."
      />
      <div className="flex flex-col gap-3">
        <ButtonLink href={`${routes.business}/new`}>Criar meu perfil</ButtonLink>
        <ButtonLink href={`${routes.business}/find`} variant="secondary">
          Já estou na lista
        </ButtonLink>
      </div>
      <ProAccount level={level} />
    </div>
  );
}
