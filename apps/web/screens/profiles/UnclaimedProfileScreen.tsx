import type { UnclaimedProfile } from '@bora-marca/contracts';

import { Notice } from '../../components/Notice';
import { PageHeading } from '../../components/PageHeading';

const date = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});

export function UnclaimedProfileScreen({ profile }: { readonly profile: UnclaimedProfile }) {
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <PageHeading
        title={profile.name}
        lead={[...profile.categories, profile.neighborhood, profile.cityName]
          .filter(Boolean)
          .join(' · ')}
      />
      <Notice tone="warning" title="Perfil não verificado">
        Ninguém deste negócio confirmou estas informações. Não é possível contratar por aqui.
      </Notice>
      <dl className="flex flex-col gap-2 text-ink">
        <div>
          <dt className="font-semibold">Origem da informação</dt>
          <dd className="break-words">
            {profile.source.url ? (
              <a href={profile.source.url} rel="nofollow" className="text-brand-blue underline">
                {profile.source.name ?? profile.source.url}
              </a>
            ) : (
              (profile.source.name ?? 'Cadastro manual')
            )}
            {profile.source.attribution ? ` · ${profile.source.attribution}` : null}
          </dd>
        </div>
        <div>
          <dt className="font-semibold">Coletada em</dt>
          <dd>{date.format(new Date(profile.source.collectedAt))}</dd>
        </div>
      </dl>
    </div>
  );
}
