import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useResource } from '../hooks/useResource';
import {
  addMonths,
  bookableRange,
  dayLabel,
  lastBookableMonth,
  monthLabel,
  monthWeeks,
  WEEKDAY_INITIALS,
} from '../lib/calendar';
import { fonts, text, theme } from '../lib/theme';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';
import { Notice } from './Notice';

/**
 * Mês a mês, com os dias sem horário desabilitados e riscados (não só pela cor). `loadKey` muda quando muda
 * o que se está consultando.
 */
export function Calendar({
  today,
  value,
  loadKey,
  loadDays,
  onSelect,
}: {
  readonly today: string;
  readonly value: string | null;
  readonly loadKey: string;
  readonly loadDays: (from: string, to: string) => Promise<readonly string[]>;
  readonly onSelect: (date: string) => void;
}) {
  const [month, setMonth] = useState(() => (value && value >= today ? value : today).slice(0, 7));
  const { resource, reload } = useResource(`days:${loadKey}:${month}`, () => {
    const { from, to } = bookableRange(month, today);
    return loadDays(from, to);
  });
  const open = new Set(resource.status === 'ready' ? resource.data : []);
  const hasPrevious = month > today.slice(0, 7);
  const hasNext = month < lastBookableMonth(today);
  return (
    <View style={styles.box}>
      <View style={styles.header}>
        <Arrow
          icon="chevron-back"
          label="Mês anterior"
          disabled={!hasPrevious}
          onPress={() => {
            setMonth(addMonths(month, -1));
          }}
        />
        <Text style={text.label} accessibilityRole="header" accessibilityLiveRegion="polite">
          {monthLabel(month)}
        </Text>
        <Arrow
          icon="chevron-forward"
          label="Próximo mês"
          disabled={!hasNext}
          onPress={() => {
            setMonth(addMonths(month, 1));
          }}
        />
      </View>
      <View style={styles.week} importantForAccessibility="no-hide-descendants">
        {WEEKDAY_INITIALS.map((day) => (
          <Text key={day} style={[text.small, styles.cell, styles.center]}>
            {day}
          </Text>
        ))}
      </View>
      {monthWeeks(month).map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map((date, position) => {
            if (!date) return <View key={position} style={styles.cell} />;
            const free = open.has(date);
            const selected = date === value;
            const state =
              resource.status === 'loading' ? ', carregando' : free ? '' : ', sem horários';
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityLabel={`${dayLabel(date)}${state}`}
                accessibilityState={{ disabled: !free, selected }}
                disabled={!free}
                onPress={() => {
                  onSelect(date);
                }}
                style={[
                  styles.cell,
                  styles.day,
                  free ? styles.free : null,
                  selected && free ? styles.selected : null,
                ]}
              >
                <Text
                  style={[
                    text.body,
                    free ? styles.freeLabel : styles.busyLabel,
                    selected && free ? styles.selectedLabel : null,
                  ]}
                >
                  {Number(date.slice(8))}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      {resource.status === 'loading' ? (
        <View
          accessible
          accessibilityLabel="Vendo os dias livres…"
          accessibilityLiveRegion="polite"
        />
      ) : resource.status === 'error' ? (
        <View style={styles.gap}>
          <Notice tone="error" live="assertive" title={resource.message} />
          <Button label="Tentar novamente" icon="refresh" onPress={reload} />
        </View>
      ) : open.size === 0 ? (
        <View style={styles.gap}>
          <Notice tone="info" live="polite" title="Sem horários neste mês" />
          {hasNext ? (
            <Button
              label="Ver o próximo mês"
              variant="secondary"
              onPress={() => {
                setMonth(addMonths(month, 1));
              }}
            />
          ) : null}
        </View>
      ) : (
        <Text style={text.small}>Os dias riscados não têm horário.</Text>
      )}
    </View>
  );
}

function Arrow({
  icon,
  label,
  disabled,
  onPress,
}: {
  readonly icon: IconName;
  readonly label: string;
  readonly disabled: boolean;
  readonly onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.arrow, disabled ? styles.hidden : null]}
    >
      <Icon name={icon} size={22} color={theme.color.brandPrimary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: theme.space[1],
    padding: theme.space[2],
    borderWidth: 1,
    borderColor: theme.color.borderSubtle,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.color.raised,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: {
    width: theme.target.minSize,
    height: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hidden: { opacity: 0.3 },
  week: { flexDirection: 'row' },
  cell: { flex: 1 },
  center: { textAlign: 'center' },
  day: {
    minHeight: theme.target.minSize,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.md,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  free: { backgroundColor: theme.color.subtle, borderColor: theme.color.raised },
  selected: { backgroundColor: theme.color.brandPrimary },
  freeLabel: { fontFamily: fonts.bodyBold, color: theme.color.ink },
  busyLabel: { color: theme.color.inkSecondary, textDecorationLine: 'line-through', opacity: 0.6 },
  selectedLabel: { color: theme.color.inverse },
  gap: { gap: theme.space[2] },
});
