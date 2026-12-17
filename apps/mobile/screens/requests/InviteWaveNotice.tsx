import type { ServiceRequest } from '@bora-marca/contracts';

import { Notice } from '../../components/Notice';
import { formatDateTime } from '../../lib/requests';

/** Transparência da regra de 6 horas (TASK-018): quando os demais recebem e que a ordem das propostas não muda. */
export function InviteWaveNotice({
  wave,
  timezone,
}: {
  readonly wave: ServiceRequest['inviteWave'];
  readonly timezone: string;
}) {
  if (!wave) return null;
  if (wave.state === 'priority_first' && wave.standardReleaseAt) {
    return (
      <Notice tone="info" title="Parte dos profissionais já recebeu o seu pedido">
        Quem tem plano Profissional Plus recebe 6 horas antes. Os demais recebem em{' '}
        {formatDateTime(wave.standardReleaseAt, timezone)}. Isso muda só o horário do convite: não
        muda a ordem das propostas, a distância, a reputação nem a sua escolha.
      </Notice>
    );
  }
  return (
    <Notice tone="info" title="Todos os profissionais elegíveis já receberam o seu pedido">
      Você escolhe entre as propostas que chegarem. Ter plano não dá posição melhor a ninguém.
    </Notice>
  );
}
