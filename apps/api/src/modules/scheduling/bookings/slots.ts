import { zonedToUtc } from '../zoned-time.js';

export interface Range {
  readonly start: Date;
  readonly end: Date;
}

export interface WeeklyRule {
  readonly weekday: number;
  readonly startLocalTime: string;
  readonly endLocalTime: string;
  readonly validFrom: string | null;
  readonly validUntil: string | null;
}

const overlaps = (a: Range, b: Range) => a.start < b.end && b.start < a.end;

/** Janelas do dia: expediente válido na data, mais aberturas extras, menos bloqueios e reservas. */
export function openSlots(input: {
  readonly date: string;
  readonly timezone: string;
  readonly rules: readonly WeeklyRule[];
  readonly extra: readonly Range[];
  readonly blocked: readonly Range[];
  readonly durationMinutes: number;
  readonly now: Date;
}): Date[] {
  const { date, timezone, durationMinutes } = input;
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  const at = (time: string) => zonedToUtc(`${date}T${time.slice(0, 5)}`, timezone);
  const windows = [
    ...input.rules
      .filter(
        (rule) =>
          rule.weekday === weekday &&
          (!rule.validFrom || rule.validFrom <= date) &&
          (!rule.validUntil || rule.validUntil >= date),
      )
      .map((rule) => ({ start: at(rule.startLocalTime), end: at(rule.endLocalTime) })),
    ...input.extra,
  ];
  const day = { start: at('00:00'), end: new Date(at('00:00').getTime() + 86_400_000) };
  const length = durationMinutes * 60_000;
  const step = Math.min(30, durationMinutes) * 60_000;
  const found = new Set<number>();
  for (const window of windows) {
    for (
      let start = window.start.getTime();
      start + length <= window.end.getTime();
      start += step
    ) {
      const slot = { start: new Date(start), end: new Date(start + length) };
      if (slot.start <= input.now || slot.start < day.start || slot.start >= day.end) continue;
      if (!input.blocked.some((item) => overlaps(slot, item))) found.add(start);
    }
  }
  return [...found].sort((a, b) => a - b).map((value) => new Date(value));
}
