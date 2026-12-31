import { BusinessManageScreen } from '../business/BusinessManageScreen';
import { ProAccount, ProLevel } from './ProAccount';

/** Aba Negócio: identificação, cadastros, pedidos e a conta. */
export function BusinessTabScreen({ businessId }: { readonly businessId: string }) {
  return (
    <BusinessManageScreen
      businessId={businessId}
      tab
      level={<ProLevel />}
      footer={<ProAccount />}
    />
  );
}
