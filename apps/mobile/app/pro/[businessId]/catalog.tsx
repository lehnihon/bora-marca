import { useProBusiness } from '../../../lib/pro-business';
import { CatalogScreen } from '../../../screens/pro/CatalogScreen';

export default function Route() {
  const businessId = useProBusiness();
  return <CatalogScreen businessId={businessId} />;
}
