import { Segmented } from '../../components/Segmented';

export type ProfileTab = 'items' | 'reviews' | 'about';

const LABELS: Record<ProfileTab, string> = {
  items: 'Itens',
  reviews: 'Avaliações',
  about: 'Sobre',
};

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
    <Segmented
      label="Sobre o negócio"
      options={tabs.map((tab) => ({ value: tab, label: LABELS[tab] }))}
      value={current}
      onChange={onChange}
    />
  );
}
