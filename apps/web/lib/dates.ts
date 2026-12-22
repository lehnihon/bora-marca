const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: 'UTC' });

/** Próximos dias civis no fuso da cidade: valor ISO e rótulo curto ("ter 22"). */
export function nextDays(count: number, timezone: string, now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: timezone }).format(now);
  return Array.from({ length: count }, (_, index) => {
    const day = new Date(Date.parse(`${today}T12:00:00Z`) + index * 86_400_000);
    const value = day.toISOString().slice(0, 10);
    return {
      value,
      label: `${weekday.format(day).replace('.', '')} ${String(day.getUTCDate())}`,
    };
  });
}
