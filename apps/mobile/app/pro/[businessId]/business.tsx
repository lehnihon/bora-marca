import { useProBusiness } from '../../../lib/pro-business';
import { BusinessTabScreen } from '../../../screens/pro/BusinessTabScreen';

export default function Route() {
  const businessId = useProBusiness();
  return <BusinessTabScreen businessId={businessId} />;
}
