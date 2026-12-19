import { useLocalSearchParams } from 'expo-router';

import { RequireSession } from '../../components/RequireSession';
import { routes } from '../../lib/navigation';
import { ClaimScreen } from '../../screens/claims/ClaimScreen';

export default function ClaimScreenRoute() {
  const { claimId } = useLocalSearchParams<{ claimId: string }>();
  return (
    <RequireSession next={routes.account}>
      <ClaimScreen claimId={claimId} />
    </RequireSession>
  );
}
