import { BusinessManageScreen } from '../business/BusinessManageScreen';
import { ProBar } from './ProBar';

/** Aba Negócio: identificação, ferramentas e cadastro. */
export function BusinessTabScreen({ businessId }: { readonly businessId: string }) {
  return <BusinessManageScreen businessId={businessId} header={(name) => <ProBar name={name} />} />;
}
