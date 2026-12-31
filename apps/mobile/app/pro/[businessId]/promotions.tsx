import { useProBusiness } from '../../../lib/pro-business';
import { ManagePromotionsScreen } from '../../../screens/promotions/ManagePromotionsScreen';

export default function Route() {
  const businessId = useProBusiness();
  // A chave recomeça a tela quando o negócio é trocado.
  return <ManagePromotionsScreen key={businessId} businessId={businessId} tab />;
}
