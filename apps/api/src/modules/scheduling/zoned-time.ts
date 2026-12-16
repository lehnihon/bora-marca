/** Conversões entre horário civil (timezone IANA) e instante UTC, sem offset fixo (FR-BOOKING-009). */
const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(timeZone: string): Intl.DateTimeFormat {
  let found = formatters.get(timeZone);
  if (!found) {
    found = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
    formatters.set(timeZone, found);
  }
  return found;
}

/** `AAAA-MM-DDTHH:mm` do instante no fuso. */
export function toLocalDateTime(instant: Date, timeZone: string): string {
  const parts = Object.fromEntries(
    formatter(timeZone)
      .formatToParts(instant)
      .map((part) => [part.type, part.value]),
  );
  return `${parts['year'] ?? ''}-${parts['month'] ?? ''}-${parts['day'] ?? ''}T${parts['hour'] ?? ''}:${parts['minute'] ?? ''}`;
}

/**
 * Instante UTC do horário civil. Hora inexistente (salto do horário de verão) avança; hora repetida usa a primeira
 * ocorrência.
 */
export function zonedToUtc(local: string, timeZone: string): Date {
  const wanted = Date.parse(`${local}:00.000Z`);
  const offsetAt = (instant: number) =>
    Date.parse(`${toLocalDateTime(new Date(instant), timeZone)}:00.000Z`) - instant;
  const day = 86_400_000;
  const candidates = [offsetAt(wanted - day), offsetAt(wanted + day)].map(
    (offset) => wanted - offset,
  );
  const exact = candidates
    .filter((instant) => toLocalDateTime(new Date(instant), timeZone) === local)
    .sort((a, b) => a - b);
  return new Date(exact[0] ?? Math.max(...candidates));
}
