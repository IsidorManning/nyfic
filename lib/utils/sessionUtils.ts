export function validateTopicId(topicId: string | number | null | undefined): string | null {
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

export function parseSupabaseTimestamp(
  value: string | Date | null | undefined
): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const str = String(value).trim();
  const containsT = str.includes('T');
  const hasZone = /Z$|[+-]\d{2}:?\d{2}$/.test(str);
  if (!containsT) {
    return new Date(str.replace(' ', 'T') + 'Z');
  }
  return new Date(hasZone ? str : `${str}Z`);
}
