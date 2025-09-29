export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

// Price in USD for the monthly Pro subscription. Keeping this here allows the
// value to be reused across the application without hard coding it in multiple
// places.
export const PRO_MONTHLY_PRICE = 3.99;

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
  free: 3,
  pro: Infinity,
};

// AI generated flashcards allowed per month
export const FLASHCARD_MONTHLY_LIMITS = {
  free: 10,
  pro: Infinity
};

// Maximum number of flashcard sets a user can have
export const FLASHCARD_SET_LIMITS = {
  free: 2,
  pro: Infinity,
};

// Maximum number of flashcards allowed in a single set
export const CARDS_PER_SET_LIMITS = {
  free: 20,
  pro: Infinity,
};

// Maximum number of custom timer backgrounds a user can upload
export const TIMER_BACKGROUND_LIMITS = {
  free: 1,
  pro: Infinity,
};

// Limits for the AI mentor chat feature
export const MENTOR_LIMITS = {
  // Free users: no access (0/day). Pro: 200/day.
  free: { days: 1, limit: 0 },
  pro: { days: 1, limit: 200 },
};

// Limits for the AI mentor insight feature per day
export const MENTOR_INSIGHT_LIMITS = {
  // Free users: disabled. Pro: unlimited.
  free: 0,
  pro: Infinity,
};

// How long to retain AI conversations in the archive. Infinity keeps them forever.
export const AI_CONVERSATION_RETENTION_DAYS = Infinity;

// TTL for cached user summaries (1 day)
export const SUMMARY_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

// Daily session creation limits (rolling 24h)
export const SESSION_DAILY_LIMITS = {
  free: 3,
  pro: Infinity,
};
