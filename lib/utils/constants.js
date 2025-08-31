export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const STILL_THERE_INTERVAL_HOURS = 3;
export const STILL_THERE_MAX_MISSES = 3;

// Price in USD for the monthly Pro subscription. Keeping this here allows the
// value to be reused across the application without hard coding it in multiple
// places.
export const PRO_MONTHLY_PRICE = 8.0;

// Upload limits by plan (bytes per file)
export const PLAN_LIMITS = {
  free: 5 * 1024 * 1024, // 5 MB per file
  pro: 500 * 1024 * 1024, // 500 MB per file
};

// Total storage limits by plan (bytes across all files)
export const PLAN_TOTAL_LIMITS = {
  free: 5 * 1024 * 1024, // 5 MB total
  pro: 500 * 1024 * 1024, // 500 MB total
};

// Maximum number of topics a user can create
export const TOPIC_LIMITS = {
  free: 5,
  pro: Infinity,
};

// AI generated flashcards allowed per month
export const FLASHCARD_MONTHLY_LIMITS = {
  free: 10,
  pro: Infinity
};

// Limits for the AI mentor chat feature
export const MENTOR_LIMITS = {
  free: { days: 7, limit: 25 },
  pro: { days: 1, limit: 200 },
};

// Limits for the AI mentor insight feature per day
export const MENTOR_INSIGHT_LIMITS = {
  free: 1,
  pro: Infinity,
};

// How long to retain AI conversations in the archive. Infinity keeps them forever.
export const AI_CONVERSATION_RETENTION_DAYS = Infinity;

// TTL for cached user summaries (1 day)
export const SUMMARY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
