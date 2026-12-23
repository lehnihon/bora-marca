import { useProBusiness } from '../../../lib/pro-business';
import { OpportunitiesScreen } from '../../../screens/requests/OpportunitiesScreen';

export default function Route() {
  const businessId = useProBusiness();
  return <OpportunitiesScreen businessId={businessId} bell />;
}
