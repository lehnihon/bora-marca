import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { text } from '../lib/theme';
import { Card } from './Card';

/** Um bloco do formulário: título e campos num cartão. O envio fica fora dele. */
export function FormCard({
  title,
  children,
}: {
  readonly title?: string;
  readonly children: ReactNode;
}) {
  return (
    <Card>
      {title ? (
        <Text style={text.heading} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
      {children}
    </Card>
  );
}
