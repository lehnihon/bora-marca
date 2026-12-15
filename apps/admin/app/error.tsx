'use client';

import { ErrorScreen } from '../screens/ErrorScreen';

export default function RouteError({
  reset,
}: {
  readonly error: Error;
  readonly reset: () => void;
}) {
  return <ErrorScreen onRetry={reset} />;
}
