import { useLocalSearchParams } from 'expo-router';

import { SignUpScreen } from '../screens/auth/SignUpScreen';

export default function SignUpRoute() {
  const { type } = useLocalSearchParams<{ type?: string }>();
  return <SignUpScreen initialType={type === 'professional' ? 'professional' : undefined} />;
}
