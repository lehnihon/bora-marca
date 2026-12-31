import { useProBusiness } from '../../../lib/pro-business';
import { BusinessTabScreen } from '../../../screens/pro/BusinessTabScreen';

export default function Route() {
  const businessId = useProBusiness();
  // A chave recomeça a tela quando o negócio é trocado.
  return <BusinessTabScreen key={businessId} businessId={businessId} />;
}
