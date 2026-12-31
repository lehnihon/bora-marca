import { useProBusiness } from '../../../lib/pro-business';
import { AgendaScreen } from '../../../screens/agenda/AgendaScreen';

export default function Route() {
  const businessId = useProBusiness();
  // A chave recomeça a tela quando o negócio é trocado.
  return <AgendaScreen key={businessId} businessId={businessId} bell />;
}
