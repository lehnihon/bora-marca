import type { AccountType } from '@bora-marca/contracts';

/** Pela ordem do nível (1 a 5); o que cada tipo de conta ganha ao chegar nele. */
export const PERKS: Record<AccountType, readonly string[]> = {
  customer: [
    '1 crédito de proposta.',
    '+1 crédito de proposta.',
    '+1 crédito de proposta e, a partir daqui, mais 1 por mês.',
    '+1 crédito de proposta.',
    '+1 crédito de proposta, completando o máximo de 5.',
  ],
  professional: [
    '1 crédito de proposta.',
    '+1 crédito.',
    '+1 crédito, medalha Ouro na listagem, 2 fotos extras por 7 dias (uma vez) e chance de ganhar o selo de comunidade.',
    '+1 crédito e medalha Platina na listagem.',
    '+1 crédito, destaque Diamante na listagem e medalha no perfil público.',
  ],
};

export const HOW_TO_EARN: Record<AccountType, readonly string[]> = {
  customer: [
    'Voltar a contratar o mesmo profissional em até 90 dias: 20 pontos (até 5 por mês).',
    'Avaliar um atendimento concluído, com qualquer nota: 5 pontos (até 5 por mês).',
  ],
  professional: [
    'Iniciar o atendimento até 10 minutos após o horário: 10 pontos (até 20 por mês).',
    'Completar o perfil, sendo dono (descrição, telefone, horários, área, logo e um item): 25 pontos.',
  ],
};
