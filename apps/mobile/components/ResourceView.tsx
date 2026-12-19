import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
    // Blocos parados (sem animação): guardam o lugar do conteúdo sem distrair.
    return (
      <View accessibilityLiveRegion="polite" style={styles.gap}>
        <Text style={text.small}>{loading}</Text>
        {[0, 1, 2].map((item) => (
          <View
            key={item}
            style={styles.skeleton}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        ))}
      </View>
    );
  }
  if (resource.status === 'error') {
    return (
      <View style={styles.gap}>
        <Notice tone="error" live="assertive" title={resource.message} />
        <Button label="Tentar novamente" icon="refresh" onPress={onRetry} />
      </View>
    );
  }
  return <>{children(resource.data)}</>;
}

const styles = StyleSheet.create({
  gap: { gap: theme.space[3] },
  skeleton: { height: 72, borderRadius: theme.radius.lg, backgroundColor: theme.color.subtle },
});
