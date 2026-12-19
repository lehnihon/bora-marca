import { ListGroup } from '../../components/ListGroup';
import { ListRow } from '../../components/ListRow';

export interface ListItem {
  readonly id: string;
  readonly name: string;
  readonly detail: string;
}

/** Lista de itens editáveis do negócio (serviços, produtos e equipe). */
export function ItemList({
  items,
  onOpen,
}: {
  readonly items: readonly ListItem[];
  readonly onOpen: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ListGroup>
      {items.map((item) => (
        <ListRow
          key={item.id}
          title={item.name}
          detail={item.detail}
          accessibilityLabel={`Editar ${item.name}`}
          onPress={() => {
            onOpen(item.id);
          }}
        />
      ))}
    </ListGroup>
  );
}
