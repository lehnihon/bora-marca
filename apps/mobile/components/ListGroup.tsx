import { Children, Fragment, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { theme } from '../lib/theme';

/** Cartão de linhas separadas por divisor. */
export function ListGroup({ children }: { readonly children: ReactNode }) {
  return (
    <View style={styles.group}>
      {Children.toArray(children).map((child, index) => (
        <Fragment key={index}>
          {index > 0 ? <View style={styles.divider} /> : null}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  divider: { height: 1, backgroundColor: theme.color.borderSubtle },
});
