// Helper functions for generating dummy analytics data
import {
  generateDummyTopicDistributionData,
  fetchLearningPathData,
  processTopicDataForKnowledge,
} from './analyticsUtils';

export const generateDummyStudyTrendsData = (date = new Date()) => {
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  let cumulative = 0;
  return Array.from({ length: days }, (_, i) => {
    const hours = +(Math.random() * 3).toFixed(2);
    cumulative += hours;
    const trend = +(cumulative / (i + 1)).toFixed(2);
    return {
      date: new Date(date.getFullYear(), date.getMonth(), i + 1)
        .toISOString()
        .split('T')[0],
      hours,
      trend,
    };
  });
};

export const generateDummyProductivityData = () =>
  Array.from({ length: 24 }, (_, hour) => ({
    hour,
    studyHours: +(Math.random() * 2).toFixed(1),
    effectiveHours: +(Math.random() * 2).toFixed(1),
  }));

export const generateDummyWeeklyData = () => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return days.map((day) => ({ day, hours: +(Math.random() * 3).toFixed(1) }));
};

export const generateDummyFocusData = () =>
  Array.from({ length: 24 }, (_, i) => ({
    time: `${i}:00`,
    avgFocusRatio: +Math.random().toFixed(2),
    avgFocusHours: +Math.random().toFixed(2),
  }));

export const generateDummyEfficiencyData = () => {
  return {
    avgPausedMinutes: +(Math.random() * 10).toFixed(2),
    avgPauseCount: +(Math.random() * 5).toFixed(2),
    totalPausedMinutes: +(Math.random() * 200).toFixed(2),
    avgBreakMinutes: +(Math.random() * 15).toFixed(2),
    interruptedCount: Math.floor(Math.random() * 50),
    completedCount: Math.floor(Math.random() * 50),
  };
};

export const generateDummyStreakData = () => {
  const today = new Date();
  const history = [];
  let current = 0;
  let longest = 0;
  let total = 0;
  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const studied = Math.random() < 0.7;
    if (studied) {
      current += 1;
      longest = Math.max(longest, current);
      total += 1;
    } else {
      current = 0;
    }
    history.push({
      date: date.toISOString().split('T')[0],
      currentStreak: current,
      longestStreak: longest,
    });
  }
  return {
    currentStreak: current,
    longestStreak: longest,
    totalStreakDays: total,
    streakHistory: history,
    averageStreakLength: total && longest ? total / longest : 0,
  };
};

export const generateDummyTopics = () => [
  {
    id: 1,
    name: 'Algebra',
    field: 'Mathematics',
    status: 'in_progress',
    theoretical: 4,
    practical: 3,
    problem_solving: 3,
    recent_practice: 3,
    average_knowledge: (3+3+3+4)/4,
    total_study_time: 7200,
    updated_at: new Date().toISOString(),
    created_at: new Date(Date.now() - 30 * 86400000).toISOString(),
    end_date: new Date(Date.now() + 30 * 86400000).toISOString(),
    description: 'Introductory algebra',
  },
  {
    id: 2,
    name: 'Physics',
    field: 'Science',
    status: 'reviewing',
    theoretical: 5,
    practical: 4,
    problem_solving: 4,
    recent_practice: 2,
    average_knowledge: (2+4+4+5)/4,
    total_study_time: 5400,
    updated_at: new Date().toISOString(),
    created_at: new Date(Date.now() - 40 * 86400000).toISOString(),
    end_date: new Date(Date.now() + 20 * 86400000).toISOString(),
    description: 'Basic physics concepts',
  },
  {
    id: 3,
    name: 'Chemistry',
    field: 'Science',
    status: 'not_started',
    theoretical: 2,
    practical: 1,
    problem_solving: 1,
    recent_practice: 0,
    average_knowledge: (0+1+1+2)/4,
    total_study_time: 3600,
    updated_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    end_date: new Date(Date.now() + 60 * 86400000).toISOString(),
    description: 'Introduction to chemistry',
  },
  {
    id: 4,
    name: 'Computer Science',
    field: 'Technology',
    status: 'mastered',
    theoretical: 5,
    practical: 5,
    problem_solving: 5,
    recent_practice: 5,
    average_knowledge: (5+5+5+5)/4,
    total_study_time: 10800,
    updated_at: new Date().toISOString(),
    created_at: new Date(Date.now() - 90 * 86400000).toISOString(),
    end_date: new Date(Date.now() - 10 * 86400000).toISOString(),
    description: 'Fundamentals of CS',
  },
];

export const generateDummySessions = (date = new Date()) => {
  const sessions = [];
  const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  for (let i = 0; i < 20; i++) {
    const day = Math.floor(Math.random() * days) + 1;
    const start = new Date(date.getFullYear(), date.getMonth(), day, Math.floor(Math.random() * 24));
    sessions.push({
      start_time: start.toISOString(),
      added_time: Math.random() < 0.5 ? 0 : (300 * (1 + Math.floor(Math.random() * 4))),
      duration: 1800 + Math.floor(Math.random() * 7200),
      knowledge_gained: +(Math.random() * 5).toFixed(2),
      focus_score: +Math.random().toFixed(2),
    });
  }
  return sessions;
};

export const generateDummyGoalsData = () => [
  {
    title: 'Complete Algebra Course',
    goal_type: 'completion',
    goal_status: 'completed',
    difficulty: 'medium',
    start_date: new Date(Date.now() - 60 * 86400000).toISOString(),
    end_date: new Date(Date.now() - 30 * 86400000).toISOString(),
    streak_target: 0,
    current_value: 0,
    progress: 100,
    target: 100,
    topic: 'Algebra',
  },
  {
    title: 'Daily Study Streak',
    goal_type: 'streak',
    goal_status: 'in_progress',
    difficulty: 'easy',
    start_date: new Date(Date.now() - 10 * 86400000).toISOString(),
    end_date: null,
    streak_target: 30,
    current_value: 7,
    progress: 25,
    target: 30,
    topic: 'General',
  },
  {
    title: 'Learn Basics of Chemistry',
    goal_type: 'completion',
    goal_status: 'in_progress',
    difficulty: 'hard',
    start_date: new Date().toISOString(),
    end_date: new Date(Date.now() + 40 * 86400000).toISOString(),
    streak_target: 0,
    current_value: 0,
    progress: 20,
    target: 100,
    topic: 'Chemistry',
  },
];

export const generateDummyTopicDistribution = generateDummyTopicDistributionData;

export const generateDummyLearningPathData = () => {
  const topics = generateDummyTopics();
  return fetchLearningPathData(topics);
};
