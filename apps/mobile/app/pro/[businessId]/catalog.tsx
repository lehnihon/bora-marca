import { useProBusiness } from '../../../lib/pro-business';
import { ItemsScreen } from '../../../screens/business/ItemsScreen';

export default function Route() {
  const businessId = useProBusiness();
  // A chave recomeça a tela quando o negócio é trocado.
  return <ItemsScreen key={businessId} businessId={businessId} bell />;
}
