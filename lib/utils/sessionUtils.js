export function validateTopicId(topicId) {
  if (!topicId) return null;
  const idStr = String(topicId);
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const numericPattern = /^\d+$/;
  if (uuidPattern.test(idStr) || numericPattern.test(idStr)) {
    return idStr;
  }
  console.error('Invalid topic ID format:', idStr);
  throw new Error('Invalid topic ID format. Expected UUID or numeric ID.');
}

/**
 * Convert a Supabase timestamp string in 'YYYY-MM-DD HH:MM:SS' format
 * (stored in UTC) to a JavaScript Date object.
 *
 * @param {string} str Timestamp from Supabase
 * @returns {Date|null} Parsed Date or null if no input provided
 */
export function parseSupabaseTimestamp(str) {
  if (!str) return null;
  const iso = str.replace(' ', 'T');
  // Supabase returns timestamps without a timezone, but they are stored in UTC.
  return new Date(iso.endsWith('Z') ? iso : iso + 'Z');
}