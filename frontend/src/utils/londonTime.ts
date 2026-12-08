/**
 * Convert between UTC instants (what the API stores) and London wall-clock times
 * (what staff type into a datetime-local input), handling GMT and BST.
 */

const LONDON_PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

/** London wall time "YYYY-MM-DDTHH:mm" for an ISO instant, ready for a datetime-local input. */
export function toLondonInput(iso: string): string {
  const p = Object.fromEntries(LONDON_PARTS.formatToParts(new Date(iso)).map(part => [part.type, part.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/**
 * ISO UTC instant for a London wall time "YYYY-MM-DDTHH:mm".
 * Returns null if the value is malformed or falls in the hour skipped when clocks go forward.
 */
export function fromLondonInput(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value.slice(0, 16));
  if (!match) return null;
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const wall = Date.UTC(year, month - 1, day, hour, minute);
  // London is UTC+0 (GMT) or UTC+1 (BST): keep the offset that round-trips.
  // In the repeated autumn hour both do; GMT (the later one) wins.
  for (const offsetMinutes of [0, 60]) {
    const instant = new Date(wall - offsetMinutes * 60_000).toISOString();
    if (toLondonInput(instant) === value.slice(0, 16)) return instant;
  }
  return null;
}
