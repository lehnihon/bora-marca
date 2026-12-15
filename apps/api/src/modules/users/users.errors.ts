import { fieldInvalid } from '../../common/errors.js';

/** Erros de regra do módulo users (ADR 0014): mensagens PT-BR num só lugar. */
export const invalidQuietHours = () =>
  fieldInvalid(
    'quietHoursEndLocal',
    'invalid_quiet_hours',
    'Início e fim do horário silencioso devem ser diferentes',
  );
