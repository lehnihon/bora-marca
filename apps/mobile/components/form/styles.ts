import { StyleSheet } from 'react-native';

import { fonts, text, theme } from '../../lib/theme';

export const fieldStyles = StyleSheet.create({
  field: { gap: theme.space[2] },
  label: text.label,
  optional: { fontFamily: fonts.body, color: theme.color.inkSecondary },
  description: text.small,
  errorRow: { flexDirection: 'row', gap: theme.space[1] },
  error: {
    flex: 1,
    fontFamily: fonts.bodySemibold,
    fontSize: theme.fontSize.sm.size,
    lineHeight: theme.fontSize.sm.lineHeight,
    color: theme.color.error,
  },
  control: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: theme.color.borderStrong,
    borderRadius: theme.radius.md,
    backgroundColor: theme.color.raised,
    paddingHorizontal: theme.space[3],
    paddingVertical: theme.space[2],
    fontFamily: fonts.body,
    fontSize: theme.fontSize.md.size,
    color: theme.color.ink,
  },
  controlFocused: { borderWidth: 2, borderColor: theme.color.focus },
  controlInvalid: { borderWidth: 2, borderColor: theme.color.error },
  secure: { paddingRight: 52 },
  reveal: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
