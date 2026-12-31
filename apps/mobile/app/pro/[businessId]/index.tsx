import { useProBusiness } from '../../../lib/pro-business';
import { TodayScreen } from '../../../screens/pro/TodayScreen';

export default function Route() {
  const businessId = useProBusiness();
  // A chave recomeça a tela quando o negócio é trocado.
  return <TodayScreen key={businessId} businessId={businessId} />;
}
