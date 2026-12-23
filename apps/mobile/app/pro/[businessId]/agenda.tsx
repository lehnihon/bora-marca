import { useProBusiness } from '../../../lib/pro-business';
import { AgendaScreen } from '../../../screens/agenda/AgendaScreen';

export default function Route() {
  const businessId = useProBusiness();
  return <AgendaScreen businessId={businessId} bell />;
}
