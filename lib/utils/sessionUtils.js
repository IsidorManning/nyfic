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
 * Convert a Supabase timestamp string to a JavaScript Date object.
 * Accepts:
 * - 'YYYY-MM-DD HH:MM:SS' (assumed UTC)
 * - ISO strings with 'Z'
 * - ISO strings with timezone offsets like '+00:00'
 */
export function parseSupabaseTimestamp(str) {
  if (!str) return null;
  const s = String(str).trim();
  const containsT = s.includes('T');
  const hasZone = /Z$|[+-]\d{2}:?\d{2}$/.test(s);
  if (!containsT) {
    // Likely 'YYYY-MM-DD HH:MM:SS'
    return new Date(s.replace(' ', 'T') + 'Z');
  }
  // Already ISO-like; only append Z if no zone provided
  return new Date(hasZone ? s : s + 'Z');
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
  const cutoffStr = cutoff.toISOString();

  const { error } = await supabase
    .from('active_sessions')
    .delete()
    .eq('user_id', userId)
    .lt('start_time', cutoffStr);

  if (error) {
    console.error('Error deleting expired active sessions:', error);
  }
}