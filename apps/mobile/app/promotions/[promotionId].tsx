import { useLocalSearchParams } from 'expo-router';

import { PromotionScreen } from '../../screens/promotions/PromotionScreen';

/** Pública: a API entrega só a projeção mínima, com ou sem sessão. */
export default function PromotionRoute() {
  const { promotionId } = useLocalSearchParams<{ promotionId: string }>();
  return <PromotionScreen promotionId={promotionId} />;
}
