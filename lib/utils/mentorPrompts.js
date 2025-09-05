export const PRESET_MENTOR_PROMPTS = {
  reflect_on_session: {
    prompt: 'How could I improve next session?',
    system: 'You are a helpful study mentor.',
  },
  weak_topic_plan: {
    prompt: (topic) => `I want help reflecting on my quiz on ${topic}—want me to make a study plan?`,
    system: 'You are a helpful study mentor.',
  },
  weekly_report: {
    prompt: 'Provide a weekly reflection report and advice based on my recent study activities.',
    system: 'You are a helpful study mentor.',
  },
  daily_reflection: {
    prompt: 'Summarize my study day and offer advice for tomorrow.',
    system: 'You are a helpful study mentor.',
  },
  analytics_insight: {
    prompt: 'Look at my study analytics and provide insights.',
    system: 'You are a helpful study mentor.',
  },
  discuss_topic: {
    prompt: (topic) => `Let’s discuss ${topic}.`,
    system: 'You are a helpful study mentor.',
  },
};