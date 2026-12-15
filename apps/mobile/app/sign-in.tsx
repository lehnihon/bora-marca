import { useLocalSearchParams } from 'expo-router';

import { safeNextPath } from '../lib/navigation';
import { SignInScreen, type SignInNotice } from '../screens/auth/SignInScreen';

/** Parâmetros podem vir de deep link: só valores conhecidos são aceitos. */
export default function SignInRoute() {
  const params = useLocalSearchParams<{
    next?: string;
    verified?: string;
    signed_out?: string;
    expired?: string;
  }>();
  const notice: SignInNotice | undefined =
    params.verified === '1'
      ? 'verified'
      : params.signed_out === '1'
        ? 'signed_out'
        : params.expired === '1'
          ? 'expired'
          : undefined;
  return <SignInScreen nextPath={safeNextPath(params.next)} notice={notice} />;
}
