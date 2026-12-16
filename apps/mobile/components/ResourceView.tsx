import type { ReactNode } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import type { Resource } from '../hooks/useResource';
import { text, theme } from '../lib/theme';
import { Button } from './Button';
import { Notice } from './Notice';

/** Estados de carregando e de erro, com nova tentativa; o conteúdo só aparece com dados. */
export function ResourceView<T>({
  resource,
  loading,
  onRetry,
  children,
}: {
  readonly resource: Resource<T>;
  readonly loading: string;
  readonly onRetry: () => void;
  readonly children: (data: T) => ReactNode;
}) {
  if (resource.status === 'loading') {
    return (
      <View accessibilityLiveRegion="polite" style={{ gap: theme.space[3] }}>
        <ActivityIndicator color={theme.color.action} />
        <Text style={text.body}>{loading}</Text>
      </View>
    );
  }
  if (resource.status === 'error') {
    return (
      <View style={{ gap: theme.space[3] }}>
        <Notice tone="error" live="assertive" title={resource.message} />
        <Button label="Tentar novamente" onPress={onRetry} />
      </View>
    );
  }
  return <>{children(resource.data)}</>;
}
