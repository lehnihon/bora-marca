import { PageHeading } from '../../components/PageHeading';

export function OwnBusinessScreen() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeading back="/requests" title="Orçamento indisponível" />
      <p>Você administra este negócio, então não pode pedir orçamento a ele.</p>
    </div>
  );
}
