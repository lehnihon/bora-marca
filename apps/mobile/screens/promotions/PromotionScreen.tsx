import { publicPromotionSchema } from '@bora-marca/contracts';
import { Text, View } from 'react-native';

import { Button } from '../../components/Button';
import { Heading } from '../../components/Heading';
import { ResourceView } from '../../components/ResourceView';
import { Screen } from '../../components/Screen';
import { useResource } from '../../hooks/useResource';
import { api } from '../../lib/api/client';
import { authClient } from '../../lib/auth/client';
import { routes } from '../../lib/navigation';
import { text, theme } from '../../lib/theme';
import { ReportPromotionForm } from './ReportPromotionForm';
import { useRouter } from '../../lib/router';
import { BackButton } from '../../components/BackBar';

const day = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'America/Sao_Paulo' });

/** Detalhe público: só oferta, nome, categoria e cidade; perfil completo, catálogo e contato pedem login. */
export function PromotionScreen({ promotionId }: { readonly promotionId: string }) {
  const router = useRouter();
  const signedIn = Boolean(authClient.useSession().data);
  const { resource, reload } = useResource(promotionId, () =>
    api.request(`/promotions/${encodeURIComponent(promotionId)}`, publicPromotionSchema),
  );
  return (
    <Screen>
      {resource.status === 'ready' ? null : <BackButton />}
      <ResourceView
        shape="detail"
        resource={resource}
        loading="Carregando a promoção…"
        onRetry={reload}
      >
        {(promotion) => (
          <View style={{ gap: theme.space[5] }}>
            <Heading
              back
              title={promotion.title}
              lead={`${promotion.businessName} · ${promotion.categoryName} · ${promotion.cityName}`}
            />
            <Text style={text.body}>{promotion.description}</Text>
            {promotion.offerTerms ? (
              <Text style={text.small}>Condições: {promotion.offerTerms}</Text>
            ) : null}
            <Text style={text.small}>
              Válida até {day.format(new Date(promotion.endsAt))}. A oferta é do profissional: o
              pagamento e a contratação são combinados direto com ele.
            </Text>
            {signedIn ? (
              <>
                <Button
                  label="Ver o perfil"
                  variant="secondary"
                  onPress={() => {
                    router.push({
                      pathname: '/profiles/[slug]',
                      params: { slug: promotion.businessSlug },
                    });
                  }}
                />
                <ReportPromotionForm promotionId={promotion.id} />
              </>
            ) : (
              <Button
                label="Entrar para ver o perfil completo ou denunciar"
                variant="secondary"
                onPress={() => {
                  router.push(routes.signIn);
                }}
              />
            )}
          </View>
        )}
      </ResourceView>
    </Screen>
  );
}
