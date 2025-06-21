// Analytics data processing helpers

// Trend line calculation using simple linear regression
export const calculateTrend = (values) => {
  const n = values.length;
  if (n < 2) return values;

  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;

  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i++) {
    const xDiff = i - xMean;
    const yDiff = values[i] - yMean;
    numerator += xDiff * yDiff;
    denominator += xDiff * xDiff;
  }

  const slope = numerator / denominator;
  const intercept = yMean - slope * xMean;
  return values.map((_, i) => slope * i + intercept);
};

// Aggregate monthly study data with trend
export const processMonthlyData = (data, startDate, endDate) => {
  const daysInMonth = new Date(
    startDate.getFullYear(),
    startDate.getMonth() + 1,
    0
  ).getDate();

  const result = Array.from({ length: daysInMonth }, (_, i) => ({
    date: new Date(startDate.getFullYear(), startDate.getMonth(), i + 1)
      .toISOString()
      .split('T')[0],
    hours: 0,
    knowledge_gained: 0,
  }));

  data.forEach((session) => {
    const sessionDate = session.start_time.split('T')[0];
    const index = new Date(sessionDate).getDate() - 1;
    const seconds =
      session.total_seconds != null ? session.total_seconds : session.duration || 0;
    result[index].hours += seconds / 3600;
    result[index].knowledge_gained += session.knowledge_gained || 0;
  });

  const trend = calculateTrend(result.map((d) => d.hours));
  return result.map((d, i) => ({ ...d, trend: trend[i] }));
};

// Aggregate data for an arbitrary date range
export const processDateRangeData = (data, startDate, endDate) => {
  const numDays = Math.round((endDate - startDate) / 86400000) + 1;
  const result = Array.from({ length: numDays }, (_, i) => {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    return { date: d.toISOString().split('T')[0], hours: 0, knowledge_gained: 0 };
  });

  data.forEach((session) => {
    const date = session.start_time.split('T')[0];
    const index = result.findIndex((r) => r.date === date);
    if (index !== -1) {
      const sec = session.total_seconds != null ? session.total_seconds : session.duration || 0;
      result[index].hours += sec / 3600;
      result[index].knowledge_gained += session.knowledge_gained || 0;
    }
  });

  const trend = calculateTrend(result.map((d) => d.hours));
  return result.map((d, i) => ({ ...d, trend: trend[i] }));
};

// Productivity by hour of day
export const processProductivityData = (data) => {
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    studyHoursSum: 0,
    effectiveHoursSum: 0,
    count: 0,
  }));

  data.forEach((s) => {
    const hour = new Date(s.start_time.replace(' ', 'T') + 'Z').getHours();
    const total = s.total_seconds ?? 0;
    const breakTime = s.break_time ?? 0;
    const paused = s.paused_seconds ?? 0;
    const effective = Math.max(0, total - breakTime - paused);
    hourly[hour].studyHoursSum += total / 3600;
    hourly[hour].effectiveHoursSum += effective / 3600;
    hourly[hour].count += 1;
  });

  return hourly.map((h) => ({
    hour: h.hour,
    studyHours: h.count ? h.studyHoursSum / h.count : 0,
    effectiveHours: h.count ? h.effectiveHoursSum / h.count : 0,
  }));
};

// Weekly distribution of study hours
export const processWeeklyData = (data) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const weekly = days.map((day) => ({ day, hours: 0 }));

  data.forEach((s) => {
    const jsDay = new Date(s.start_time.replace(' ', 'T') + 'Z').getDay();
    const index = (jsDay + 6) % 7;
    weekly[index].hours += s.total_seconds / 3600;
  });

  return weekly;
};

// Focus ratios by hour
export const processFocusData = (data) => {
  const hourly = Array.from({ length: 24 }, (_, i) => ({
    time: `${i}:00`,
    ratioSum: 0,
    focusHoursSum: 0,
    count: 0,
  }));

  data.forEach((s) => {
    const hour = new Date(s.start_time.replace(' ', 'T') + 'Z').getHours();
    const total = s.total_seconds ?? s.duration ?? 0;
    const breakSec = s.break_time ?? s.break_duration ?? 0;
    const paused = s.paused_seconds ?? 0;
    const active = Math.max(0, total - breakSec - paused);
    const ratio = total > 0 ? active / total : 0;
    hourly[hour].ratioSum += ratio;
    hourly[hour].focusHoursSum += active / 3600;
    hourly[hour].count += 1;
  });

  return hourly.map((h) => ({
    time: h.time,
    avgFocusRatio: h.count ? h.ratioSum / h.count : 0,
    avgFocusHours: h.count ? h.focusHoursSum / h.count : 0,
  }));
};

// Pause and break metrics
export const processEfficiencyMetrics = (data) => {
  const totalSessions = data.length;
  if (!totalSessions) {
    return {
      avgPausedMinutes: 0,
      avgPauseCount: 0,
      totalPausedMinutes: 0,
      avgBreakMinutes: 0,
      interruptedCount: 0,
      completedCount: 0,
    };
  }

  const sum = (key) => data.reduce((acc, s) => acc + (s[key] ?? 0), 0);
  const totalPausedSeconds = sum('paused_seconds');
  const totalPauseCount = sum('pause_count');
  const totalBreakSeconds = sum('break_time');
  const interruptedCount = data.filter((s) => s.interrupted).length;

  return {
    avgPausedMinutes: totalPausedSeconds / 60 / totalSessions,
    avgPauseCount: totalPauseCount / totalSessions,
    totalPausedMinutes: totalPausedSeconds / 60,
    avgBreakMinutes: totalBreakSeconds / 60 / totalSessions,
    interruptedCount,
    completedCount: totalSessions - interruptedCount,
  };
};

// Added time statistics
export const processAddedTimeData = (data) => {
  const added = data.filter((s) => (s.added_time ?? 0) > 0);
  const totalAddedSeconds = data.reduce((sum, s) => sum + (s.added_time ?? 0), 0);
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const histogram = days.map((day) => ({ day, minutes: 0 }));

  added.forEach((s) => {
    if (!s.start_time) return;
    const d = new Date(s.start_time);
    if (isNaN(d)) return;
    const index = (d.getDay() + 6) % 7;
    histogram[index].minutes += (s.added_time ?? 0) / 60;
  });

  return {
    pie: [
      { name: 'Added Time', value: added.length },
      { name: 'No Added Time', value: data.length - added.length },
    ],
    histogram,
    avgAddedMinutes: data.length ? totalAddedSeconds / 60 / data.length : 0,
    avgAddedMinutesWhenAdded: added.length ? totalAddedSeconds / 60 / added.length : 0,
  };
};

// Compute intervals between sessions
export const calculateSessionIntervals = (sessions) => {
  if (!sessions || sessions.length < 2) return { intervals: [], averageHours: 0 };

  const sorted = sessions
    .filter((s) => s.start_time && s.end_time)
    .sort(
      (a, b) =>
        new Date(a.start_time.replace(' ', 'T') + 'Z') -
        new Date(b.start_time.replace(' ', 'T') + 'Z')
    );

  const intervals = [];
  for (let i = 1; i < sorted.length; i++) {
    const prevEnd = new Date(sorted[i - 1].end_time.replace(' ', 'T') + 'Z');
    const start = new Date(sorted[i].start_time.replace(' ', 'T') + 'Z');
    intervals.push((start - prevEnd) / 3600000);
  }

  return {
    intervals,
    averageHours: intervals.reduce((sum, h) => sum + h, 0) / intervals.length,
  };
};

// Convert topics to knowledge ratings
export const processTopicDataForKnowledge = (topics) => {
  if (!topics || !topics.length) return [];
  return topics
    .map((t) => {
      const theoretical = t.theoretical ?? 0;
      const practical = t.practical ?? 0;
      const problemSolving = t.problem_solving ?? 0;
      const ratings = [theoretical, practical, problemSolving].filter((r) => r > 0);
      const averageRating = ratings.length ? ratings.reduce((sum, r) => sum + r, 0) / ratings.length : 0;
      return {
        name: t.name,
        rating: averageRating,
        theoretical,
        practical,
        problemSolving,
        recentPractical: t.recent_practical,
      };
    })
    .sort((a, b) => b.rating - a.rating);
};

// Dummy distribution used for topics until real data is available
export const generateDummyTopicDistributionData = () => [
  { name: 'Mathematics', studyTime: 7200, sessions: 4 },
  { name: 'Physics', studyTime: 5400, sessions: 3 },
  { name: 'Computer Science', studyTime: 10800, sessions: 6 },
  { name: 'Chemistry', studyTime: 3600, sessions: 2 },
];

// Format learning path objects from raw topic data
export const fetchLearningPathData = (topicData) => {
  if (!topicData || !topicData.length) return [];

  return topicData
    .filter((topic) => {
      const isActive = topic.status === 'in_progress' || topic.status === 'reviewing';
      const isPlanned =
        topic.status === 'not_started' &&
        topic.end_date &&
        new Date(topic.end_date) > new Date();
      const isRecentlyMastered =
        topic.status === 'mastered' &&
        topic.end_date &&
        new Date() - new Date(topic.end_date) <= 30 * 24 * 60 * 60 * 1000;
      return isActive || isPlanned || isRecentlyMastered;
    })
    .map((topic) => {
      const theoretical = topic.theoretical || 0;
      const practical = topic.practical || 0;
      const problemSolving = topic.problem_solving || 0;
      const recentPractice = topic.recent_practice || 0;
      const progress = Math.round(((theoretical + practical + problemSolving + recentPractice) / 20) * 100);

      return {
        id: topic.id,
        name: topic.name,
        status: topic.status,
        progress: Math.min(progress, 100),
        startDate: topic.created_at,
        targetDate: topic.end_date,
        prerequisites: [],
        description: topic.description,
        field: topic.field,
        isRecentlyMastered:
          topic.status === 'mastered' &&
          topic.end_date &&
          new Date() - new Date(topic.end_date) <= 30 * 24 * 60 * 60 * 1000,
      };
    })
    .sort((a, b) => {
      const statusOrder = { in_progress: 0, reviewing: 1, not_started: 2, mastered: 3 };
      const diff = statusOrder[a.status] - statusOrder[b.status];
      return diff !== 0 ? diff : new Date(a.startDate) - new Date(b.startDate);
    });
};
