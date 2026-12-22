import { RequireSession } from '../components/RequireSession';
import { routes } from '../lib/navigation';
import { EditProfileScreen } from '../screens/account/EditProfileScreen';

export default function EditProfileRoute() {
  return (
    <RequireSession next={routes.editProfile}>
      <EditProfileScreen />
    </RequireSession>
  );
}
