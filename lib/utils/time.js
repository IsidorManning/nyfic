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
		} catch {}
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