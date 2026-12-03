import crypto from 'node:crypto';

/** Small, stable, dependency-free 32-bit string hash (FNV-1a). */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Deterministic pseudo-random generator seeded from a string. */
export function seededRandom(seed: string): () => number {
  let state = hashString(seed) || 1;
  return () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5; state >>>= 0;
    return state / 0x100000000;
  };
}

export const newId = (prefix = ''): string =>
  `${prefix}${crypto.randomBytes(9).toString('hex')}`;

export const randomDigits = (n: number): string => {
  let out = '';
  while (out.length < n) out += crypto.randomInt(0, 10).toString();
  return out;
};

export const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export const hmacSha256 = (payload: string, secret: string) =>
  crypto.createHmac('sha256', secret).update(payload).digest('hex');

/** "HH:MM" -> minutes from midnight */
export const timeToMinutes = (t: string): number => {
  const [h, m] = t.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
};

export const minutesToTime = (mins: number): string => {
  const m = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export const addMinutes = (t: string, delta: number) => minutesToTime(timeToMinutes(t) + delta);

/** Duration between two stop times, accounting for day rollover. */
export function durationBetween(
  from: { time: string; day: number },
  to: { time: string; day: number },
): number {
  return (to.day - from.day) * 1440 + timeToMinutes(to.time) - timeToMinutes(from.time);
}

export const formatDuration = (mins: number): string => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
};

/** ISO date (YYYY-MM-DD) -> JS weekday 1..7 (Mon..Sun) */
export const isoWeekday = (iso: string): number => {
  const d = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
};

export const todayIso = (): string => new Date().toISOString().slice(0, 10);

export const isValidIsoDate = (s: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));

export const addDaysIso = (iso: string, days: number): string => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};

export const daysBetweenIso = (a: string, b: string): number =>
  Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Railway-style fare rounding: nearest 5 rupees. */
export const roundFare = (n: number): number => Math.max(0, Math.round(n / 5) * 5);

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

export const pick = <T,>(arr: T[], rnd: () => number): T => arr[Math.floor(rnd() * arr.length)] as T;
