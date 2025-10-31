export const formatSessionsForPrompt = (
  sessions: Array<Record<string, any>> = []
): string => {
  if (!sessions.length) return 'No study sessions recorded.';
  return sessions
    .map((session) => {
      const totalSeconds = session.total_seconds ?? session.duration ?? 0;
      const hours = (totalSeconds / 3600).toFixed(2);
      const topic = session.topic_name || 'General';
      return `Topic: ${topic}, Hours: ${hours}`;
    })
    .join('\n');
};

interface WeeklySummary {
  totalHours: number;
  mostStudiedTopic: string;
  focusAvg: number;
  currentStreak: number;
}

export const buildWeeklyRecapPrompt = (summary: WeeklySummary | null): string => {
  if (!summary) return 'No data available.';
  const { totalHours, mostStudiedTopic, focusAvg, currentStreak } = summary;
  return (
    'Here are my study stats for the last week:\n' +
    `Total hours: ${totalHours.toFixed(2)}\n` +
    `Most studied topic: ${mostStudiedTopic}\n` +
    `Average focus: ${(focusAvg * 100).toFixed(0)}%\n` +
    `Current streak: ${currentStreak} days.\n` +
    'Provide a short motivational recap and tips.'
  );
};

export const extractJson = (content?: string): unknown => {
  const raw = typeof content === 'string' ? content : '';
  let text = raw.trim();
  const codeMatch = text.match(/```json\s*([\s\S]*?)\s*```/i);
  if (codeMatch) {
    text = codeMatch[1] ?? '';
  }

  try {
    return JSON.parse(text);
  } catch (err) {
    const firstBrace = Math.min(
      ...[text.indexOf('['), text.indexOf('{')].filter((i) => i !== -1)
    );
    const lastBrace = Math.max(text.lastIndexOf(']'), text.lastIndexOf('}'));
    if (Number.isFinite(firstBrace) && lastBrace > firstBrace) {
      try {
        return JSON.parse(text.slice(firstBrace, lastBrace + 1));
      } catch {
        // pass through to final return
      }
    }
  }

  return null;
};
