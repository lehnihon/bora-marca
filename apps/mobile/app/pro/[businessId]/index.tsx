import { useProBusiness } from '../../../lib/pro-business';
import { TodayScreen } from '../../../screens/pro/TodayScreen';

export default function Route() {
  const businessId = useProBusiness();
  return <TodayScreen businessId={businessId} />;
}
