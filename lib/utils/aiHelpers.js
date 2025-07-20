export const formatSessionsForPrompt = (sessions = []) => {
  if (!sessions.length) return 'No study sessions recorded.';
  return sessions
    .map((s) => {
      const hrs = ((s.total_seconds ?? s.duration ?? 0) / 3600).toFixed(2);
      const topic = s.topic_name || 'General';
      return `Topic: ${topic}, Hours: ${hrs}`;
    })
    .join('\n');
};

export const buildWeeklyRecapPrompt = (summary) => {
  if (!summary) return 'No data available.';
  const { totalHours, mostStudiedTopic, focusAvg, currentStreak } = summary;
  return (
    `Here are my study stats for the last week:\n` +
    `Total hours: ${totalHours.toFixed(2)}\n` +
    `Most studied topic: ${mostStudiedTopic}\n` +
    `Average focus: ${(focusAvg * 100).toFixed(0)}%\n` +
    `Current streak: ${currentStreak} days.\n` +
    `Provide a short motivational recap and tips.`
  );
};

export const extractJson = (content) => {
  let text = content.trim();
  const codeMatch = text.match(/```json\s*([\s\S]*?)\s*```/i);
  if (codeMatch) {
    text = codeMatch[1];
  }

  try {
    return JSON.parse(text);
  } catch (err) {
    const firstBrace = Math.min(
      ...[text.indexOf('['), text.indexOf('{')].filter((i) => i !== -1)
    );
    const lastBrace = Math.max(
      text.lastIndexOf(']'),
      text.lastIndexOf('}')
    );
    if (firstBrace !== -1 && lastBrace !== -1) {
      const possible = text.slice(firstBrace, lastBrace + 1);
      return JSON.parse(possible);
    }
    throw err;
  }
};