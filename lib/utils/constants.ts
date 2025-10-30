export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const PRO_MONTHLY_PRICE = 3.99;

export const PLAN_LIMITS = {
  free: 5 * 1024 * 1024,
  pro: 500 * 1024 * 1024,
} as const;

export const PLAN_TOTAL_LIMITS = {
  free: 5 * 1024 * 1024,
  pro: 500 * 1024 * 1024,
} as const;

export const TOPIC_LIMITS = {
  free: 3,
  pro: Infinity,
} as const;

export const CARDS_PER_SET_LIMITS = {
  free: 20,
  pro: Infinity,
} as const;

export const TIMER_BACKGROUND_LIMITS = {
  free: 1,
  pro: Infinity,
} as const;

export const MENTOR_LIMITS = {
  free: { days: 1, limit: 0 },
  pro: { days: 1, limit: 200 },
} as const;

export const MENTOR_INSIGHT_LIMITS = {
  free: 0,
  pro: Infinity,
} as const;

export const AI_CONVERSATION_RETENTION_DAYS = Infinity;

export const SUMMARY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export const SESSION_DAILY_LIMITS = {
  free: 3,
  pro: Infinity,
} as const;
