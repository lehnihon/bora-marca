import type { ServiceRequest } from '@bora-marca/contracts';

import { Notice } from '../../components/Notice';

const hour = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

/** Transparência da regra de 6 horas (TASK-018): quem recebeu, quando o resto recebe e que isso não muda as propostas. */
export function InviteWaveNotice({ wave }: { readonly wave: ServiceRequest['inviteWave'] }) {
  if (!wave) return null;
  if (wave.state === 'priority_first' && wave.standardReleaseAt) {
    return (
      <Notice tone="info" title="Parte dos profissionais já recebeu o seu pedido">
        Quem tem plano Profissional Plus recebe 6 horas antes. Os demais recebem em{' '}
        {hour.format(new Date(wave.standardReleaseAt))}. Isso muda só o horário do convite: não muda
        a ordem das propostas, a distância, a reputação nem a sua escolha.
      </Notice>
    );
  }
  return (
    <Notice tone="info" title="Todos os profissionais elegíveis já receberam o seu pedido">
      Você escolhe entre as propostas que chegarem. Ter plano não dá posição melhor a ninguém.
    </Notice>
  );
}
