import { Pressable, StyleSheet, Text, View } from 'react-native';

import { text, theme } from '../../lib/theme';

export type ProfileTab = 'items' | 'reviews' | 'about';

const LABELS: Record<ProfileTab, string> = {
  items: 'Itens',
  reviews: 'Avaliações',
  about: 'Sobre',
};

/** Abas sublinhadas do perfil; a aberta também vai em negrito, não só na cor. */
export function ProfileTabs({
  tabs,
  current,
  onChange,
}: {
  readonly tabs: readonly ProfileTab[];
  readonly current: ProfileTab;
  readonly onChange: (tab: ProfileTab) => void;
}) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel="Sobre o negócio" style={styles.list}>
      {tabs.map((tab) => {
        const selected = tab === current;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              onChange(tab);
            }}
            style={[styles.tab, selected ? styles.selected : null]}
          >
            <Text style={selected ? text.label : text.small}>{LABELS[tab]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    flexDirection: 'row',
    gap: theme.space[5],
    borderBottomWidth: 1,
    borderBottomColor: theme.color.borderSubtle,
  },
  tab: {
    minHeight: theme.target.minSize,
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  selected: { borderBottomColor: theme.color.accent },
});
