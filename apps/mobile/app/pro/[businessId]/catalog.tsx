import { useProBusiness } from '../../../lib/pro-business';
import { ItemsScreen } from '../../../screens/business/ItemsScreen';

export default function Route() {
  const businessId = useProBusiness();
  return <ItemsScreen businessId={businessId} bell />;
}
