import { StyleSheet } from 'react-native';

import { fonts, text, theme } from '../../lib/theme';

export const fieldStyles = StyleSheet.create({
  field: { gap: theme.space[2] },
  label: text.label,
  optional: { fontFamily: fonts.body, color: theme.color.inkSecondary },
  description: text.small,
  error: {
    fontFamily: fonts.bodySemibold,
    fontSize: theme.fontSize.sm.size,
    lineHeight: theme.fontSize.sm.lineHeight,
    color: theme.color.error,
  },
  control: {
    minHeight: theme.target.minSize,
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.color.raised,
    paddingHorizontal: theme.space[3],
    paddingVertical: theme.space[2],
    fontFamily: fonts.body,
    fontSize: theme.fontSize.md.size,
    color: theme.color.ink,
  },
  controlFocused: { borderWidth: 2, borderColor: theme.color.focus },
  controlInvalid: { borderWidth: 2, borderColor: theme.color.error },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
