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
