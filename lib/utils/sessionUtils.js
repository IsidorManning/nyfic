import { supabase } from '../supabaseClient';
import { EXPIRED_SESSION_HOURS } from './constants';

/** * Validate a topic ID, which can be either a UUID or a numeric ID.
 * Returns the ID as a string if valid, otherwise throws an error.
 *
 * @param {string|number} topicId The topic ID to validate
 * @returns {string|null} Validated topic ID or null if no input provided
 * @throws {Error} If the topic ID format is invalid
 */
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

/**
 * Delete any active sessions older than 'EXPIRED_SESSION_HOURS' number of hours.
 *
 * @param {string} userId - The user id whose sessions to clean up.
 * @param {number} hours - Expiration threshold in hours. Defaults to 12.
 */
export async function deleteExpiredActiveSessions(userId) {
  if (!userId) return;

  const cutoff = new Date(Date.now() - EXPIRED_SESSION_HOURS * 60 * 60 * 1000);
  const cutoffStr = cutoff.toISOString().slice(0, 19).replace('T', ' ');

  const { error } = await supabase
    .from('active_sessions')
    .delete()
    .eq('user_id', userId)
    .lt('start_time', cutoffStr);

  if (error) {
    console.error('Error deleting expired active sessions:', error);
  }
}