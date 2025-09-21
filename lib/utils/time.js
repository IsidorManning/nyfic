import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezonePlugin from 'dayjs/plugin/timezone';

// Initialize dayjs plugins once
dayjs.extend(utc);
dayjs.extend(timezonePlugin);

/**
 * Get the current user timezone preference.
 * Order of precedence:
 * - localStorage 'timezone'
 * - Intl resolved timezone from the browser
 * - 'UTC'
 */
export function getUserTimezone() {
  if (typeof window !== 'undefined') {
    const stored = window.localStorage?.getItem('timezone');
    if (stored && typeof stored === 'string') return stored;
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz) return tz;
    } catch { }
  }
  return 'UTC';
}

/**
 * Convert a JS Date or timestamp string to a local-day key (YYYY-MM-DD)
 * using the provided timezone (defaults to user timezone).
 */
export function toLocalDayKey(input, tz = getUserTimezone()) {
  const d = input instanceof Date ? input : new Date(input);
  return dayjs(d).tz(tz).format('YYYY-MM-DD');
}

/**
 * Given a local calendar date (JS Date) and timezone, return the UTC ISO strings
 * representing the inclusive start and end instants that bound that local day.
 */
export function localDayBoundsToUtcIso(date, tz = getUserTimezone()) {
  const startUtc = dayjs.tz(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()),
    tz
  ).startOf('day').utc().toISOString();
  const endUtc = dayjs.tz(
    new Date(date.getFullYear(), date.getMonth(), date.getDate()),
    tz
  ).endOf('day').utc().toISOString();
  return [startUtc, endUtc];
}

/**
 * Given a month anchor date (any day within the month), return UTC ISO strings
 * for the month range that matches local month boundaries in the given timezone.
 */
export function localMonthBoundsToUtcIso(date, tz = getUserTimezone()) {
  const startOfMonthLocal = dayjs.tz(
    new Date(date.getFullYear(), date.getMonth(), 1),
    tz
  ).startOf('day');
  const endOfMonthLocal = dayjs.tz(
    new Date(date.getFullYear(), date.getMonth() + 1, 0),
    tz
  ).endOf('day');
  return [startOfMonthLocal.utc().toISOString(), endOfMonthLocal.utc().toISOString()];
}

/**
 * Build an array of YYYY-MM-DD local-day keys for the month of the provided date.
 */
export function listLocalDayKeysForMonth(date, tz = getUserTimezone()) {
  const start = dayjs.tz(new Date(date.getFullYear(), date.getMonth(), 1), tz);
  const end = dayjs.tz(new Date(date.getFullYear(), date.getMonth() + 1, 0), tz);
  const days = end.date();
  const keys = [];
  for (let i = 1; i <= days; i++) {
    keys.push(start.date(i).format('YYYY-MM-DD'));
  }
  return keys;
}

/**
 * Determine the user's preferred time format (12h or 24h).
 * Falls back to 12h for America/* timezones and 24h otherwise.
 */
export function getUserTimeFormat() {
  if (typeof window !== 'undefined') {
    const pref = window.localStorage?.getItem('timeFormat');
    if (pref === '12h' || pref === '24h') return pref;
  }
  const tz = getUserTimezone();
  return tz.startsWith('America/') ? '12h' : '24h';
}

/**
 * Format a date string in the user's timezone.
 */
export function formatDate(input, tz = getUserTimezone(), options = {}) {
  const d = input instanceof Date ? input : new Date(input);
  return d.toLocaleDateString(undefined, { timeZone: tz, ...options });
}

/**
 * Format a time string respecting timezone and user preference.
 */
export function formatTime(input, tz = getUserTimezone(), options = {}) {
  const d = input instanceof Date ? input : new Date(input);
  const hour12 = getUserTimeFormat() === '12h';
  return d.toLocaleTimeString(undefined, {
    timeZone: tz,
    hour: 'numeric',
    minute: '2-digit',
    hour12,
    ...options,
  });
}

/**
 * Format date and time respecting timezone and user preference.
 */
export function formatDateTime(input, tz = getUserTimezone(), options = {}) {
  const d = input instanceof Date ? input : new Date(input);
  const hour12 = getUserTimeFormat() === '12h';
  return d.toLocaleString(undefined, { timeZone: tz, hour12, ...options });
}

/**
 * Format a decimal hour value into "Hh Mm".
 */
export function formatHoursMinutes(hours) {
  const wholeHours = Math.floor(hours);
  let minutes = Math.round((hours - wholeHours) * 60);
  let h = wholeHours;
  if (minutes === 60) {
    h += 1;
    minutes = 0;
  }
  return `${h}h ${minutes}m`;
}