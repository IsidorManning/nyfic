/**
 * Helper utilities to transform various database records into plain text
 * descriptions. The resulting strings are fed to OpenAI's embedding API so the
 * wording should be human readable and contain the important fields of the
 * record. Each function here accepts a database row and returns a single
 * descriptive string summarising that record.
 */

/**
 * Convert a study session record to a single line of text describing that
 * session. The output includes timings, topic information and whether the
 * session was interrupted so the embedding captures the essence of the study
 * activity. 
 */
export function sessionToText(rec) {
  const type = rec.pomodoro ? 'Pomodoro' : 'Standard';
  const topic = rec.topic_name || 'General';
  const durationSec = rec.total_seconds || 0;
  const durationMin = (durationSec / 60).toFixed(1);
  const pausedSec = rec.paused_seconds || 0;
  const pausedMin = (pausedSec / 60).toFixed(1);
  const breakSec = rec.break_time || 0;
  const breakMin = (breakSec / 60).toFixed(1);
  const added = rec.added_time || 0;
  const status = rec.interrupted ? 'interrupted' : 'completed';
  const start = rec.start_time ? `started at ${new Date(rec.start_time).toISOString()}` : '';
  const end = rec.end_time ? `ended at ${new Date(rec.end_time).toISOString()}` : '';
  const notes = rec.notes ? `Notes: ${rec.notes}` : '';

  return [
    `${type} study session on ${topic}`,
    `${durationMin} minutes total`,
    `paused ${pausedMin} minutes`,
    `breaks ${breakMin} minutes`,
    `added ${added} minutes`,
    `status: ${status}`,
    start,
    end,
    notes
  ]
    .filter(Boolean)
    .join('; ');
}

/**
 * Convert a topic record to text summarising the key properties of the topic.
 * This includes name, field, time spent studying and any notes so that the
 * embedding reflects the user's relationship with the topic.
*/
export function topicToText(rec) {
  const name = rec.name || 'Unnamed topic';
  const field = rec.field ? `Field: ${rec.field}` : '';
  const desc = rec.description ? `Description: ${rec.description}` : '';
  const notes = rec.notes ? `Notes: ${rec.notes}` : '';
  const theoretical = rec.theoretical != null ? `theoretical ${rec.theoretical} h` : '';
  const practical = rec.practical != null ? `practical ${rec.practical} h` : '';
  const problemSolv = rec.problem_solving != null ? `problem solving ${rec.problem_solving} h` : '';
  const recent = rec.recent_practice != null ? `recent practice ${rec.recent_practice} sessions` : '';
  const totalTime = rec.total_study_time != null ? `total study ${(rec.total_study_time / 60).toFixed(1)} minutes` : '';
  const avgKnow = rec.average_knowledge != null ? `avg knowledge ${rec.average_knowledge}/5` : '';
  const status = rec.status ? `status: ${rec.status}` : '';

  return [
    `Topic "${name}"`,
    field,
    desc,
    notes,
    theoretical,
    practical,
    problemSolv,
    recent,
    totalTime,
    avgKnow,
    status
  ]
    .filter(Boolean)
    .join('; ');
}

/**
 * Convert a study goal record into a short description capturing the goal's
 * target, progress and status. The text is used to generate embeddings so we
 * include fields that describe the goal succinctly.
*/
export function goalToText(rec) {
  const title = rec.title || rec.goal_type || 'Untitled goal';
  const desc = rec.description ? rec.description : '';
  const target = rec.target_value != null ? `target ${rec.target_value}` : '';
  const current = rec.current_value != null ? `current ${rec.current_value.toFixed(4)}` : '';
  const status = rec.goal_status ? `status: ${rec.goal_status}` : '';
  const period = rec.start_date ? `started ${new Date(rec.start_date).toISOString().split('T')[0]}` : '';
  const streak = rec.current_streak != null ? `streak ${rec.current_streak}` : '';

  return [
    `${title}`,
    desc,
    target,
    current,
    status,
    period,
    streak
  ]
    .filter(Boolean)
    .join('; ');
}

/**
 * Convert an uploaded study material record to text. Only the most relevant
 * properties such as the title, description and file URL are included so the
 * embedding captures what the material represents without the binary file
 * contents.
 */
export function materialToText(rec) {
  const title = rec.title || 'Untitled material';
  const desc = rec.description ? `Description: ${rec.description}` : '';
  const url = rec.file_url ? `URL: ${rec.file_url}` : '';

  return [`Material "${title}"`, desc, url]
    .filter(Boolean)
    .join('; ');
}
