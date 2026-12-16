import { toLocalDateTime, zonedToUtc } from '../scheduling/zoned-time.js';

const day = 86_400_000;
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/**
 * Próximo instante em que se pode avisar, no fuso de quem recebe (FR-NOTIFICATION-015). Fora do horário silencioso
 * devolve o próprio instante; o intervalo pode atravessar a meia-noite.
 */
export function outOfQuietHours(
  at: Date,
  timeZone: string,
  startLocal: string,
  endLocal: string,
): Date {
  const local = toLocalDateTime(at, timeZone);
  const now = minutes(local.slice(11));
  const start = minutes(startLocal);
  const end = minutes(endLocal);
  const quiet = start < end ? now >= start && now < end : now >= start || now < end;
  if (!quiet) return at;
  const today = local.slice(0, 10);
  // Antes da meia-noite, o fim é no dia seguinte.
  const date =
    now < end ? today : new Date(Date.parse(`${today}T00:00:00Z`) + day).toISOString().slice(0, 10);
  return zonedToUtc(`${date}T${endLocal.slice(0, 5)}`, timeZone);
}
