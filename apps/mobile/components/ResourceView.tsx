import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import type { Resource } from '../hooks/useResource';
import { theme } from '../lib/theme';
import { Button } from './Button';
import { Notice } from './Notice';
import { Skeleton, type SkeletonShape } from './Skeleton';

/** Estados de carregando e de erro, com nova tentativa; o conteúdo só aparece com dados. */
export function ResourceView<T>({
  resource,
  loading,
  onRetry,
  children,
  shape,
}: {
  readonly resource: Resource<T>;
  readonly loading: string;
  readonly shape?: SkeletonShape;
  readonly onRetry: () => void;
  readonly children: (data: T) => ReactNode;
}) {
  if (resource.status === 'loading') {
    return (
      // Na tela vai só o esqueleto; o texto é anunciado ao leitor de tela.
      <View accessible accessibilityLabel={loading} accessibilityLiveRegion="polite">
        <Skeleton shape={shape} />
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
});
