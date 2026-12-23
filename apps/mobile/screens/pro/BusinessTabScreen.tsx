import { BusinessManageScreen } from '../business/BusinessManageScreen';
import { ProAccount } from './ProAccount';
import { ProBar } from './ProBar';

/** Aba Negócio: identificação, ferramentas, cadastro e a conta. */
export function BusinessTabScreen({ businessId }: { readonly businessId: string }) {
  return (
    <BusinessManageScreen
      businessId={businessId}
      tab
      header={(name) => <ProBar name={name} />}
      footer={<ProAccount />}
    />
  );
}
