"use client"
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
  ComposedChart,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
  LineChart,
  Legend
} from 'recharts';
import { 
  IconChevronLeft, 
  IconChevronRight, 
  IconTrendingUp, 
  IconClock, 
  IconTarget,
  IconCalendar,
  IconBrain,
  IconInfoCircle,
  IconChevronDown,
  IconFlame,
  IconTrophy,
  IconChartBar,
  IconTimeDuration30,
  IconCalendarStats,
  IconBook
} from '@tabler/icons-react';
import { Tooltip as MuiTooltip, Accordion, AccordionSummary, AccordionDetails, Typography, CircularProgress } from '@mui/material';
import StudyTrends from '@/components/analytics/StudyTrends';
import ProductivityInsights from '@/components/analytics/ProductivityInsights';
import WeeklyPatterns from '@/components/analytics/WeeklyPatterns';
import FocusMetrics from '@/components/analytics/FocusMetrics';
import StreakAnalytics from '@/components/analytics/StreakAnalytics';
import LearningPath from '@/components/analytics/LearningPath';
import TopicDistribution from '@/components/analytics/TopicDistribution';
import InsightCard from '@/components/analytics/InsightCard';
import TopicKnowledge from '@/components/analytics/TopicKnowledge';
import LearningEfficiency from '@/components/analytics/LearningEfficiency';
import GoalAnalytics from '@/components/analytics/GoalAnalytics';
import AdvancedTopicAnalysis from '@/components/analytics/AdvancedTopicAnalysis';

const COLORS = ['#CEABB1', '#6366f1', '#7DCEA0'];

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [monthlyData, setMonthlyData] = useState([]);
  const [productivityData, setProductivityData] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [focusData, setFocusData] = useState([]);
  const [streakData, setStreakData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [topicData, setTopicData] = useState([]);
  const [learningPathData, setLearningPathData] = useState([]);
  const [topicDistributionData, setTopicDistributionData] = useState([]);
  const [goalsData, setGoalsData] = useState([]);
  const [expandedSection, setExpandedSection] = useState('time-analysis');

  // Add hash navigation handling
  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.slice(1);
      if (hash) {
        setExpandedSection(hash);
        const element = document.getElementById(hash);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth' });
        }
      }
    };

    // Handle initial hash
    handleHashChange();

    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await fetchMonthlyData(currentMonth);
        await fetchProductivityData();
        await fetchWeeklyData();
        await fetchFocusData();
        await fetchStreakData();
        await fetchTopicData();
        await fetchTopicDistributionData();
        await fetchGoalsData();
      } catch (error) {
        console.error('Error loading analytics data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [currentMonth]);

  useEffect(() => {
    if (topicData.length > 0) {
      console.log('Topic data changed, updating learning path...');
      fetchLearningPathData();
    }
  }, [topicData]);

  const fetchMonthlyData = async (date) => {
    if (!user) return;
    
    const startDate = new Date(date.getFullYear(), date.getMonth(), 1);
    const endDate = new Date(date.getFullYear(), date.getMonth() + 1, 0);
    
    const { data, error } = await supabase
      .from('study_sessions')
      .select('*')
      .gte('start_time', startDate.toISOString())
      .lte('start_time', endDate.toISOString())
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching monthly data:', error);
      return;
    }

    // Calculate knowledge gained for each session
    const processedData = data.map(session => {
      const topic = session.topics;
      const knowledgeGained = topic ? (
        (topic.theoretical || 0) +
        (topic.practical || 0) +
        (topic.problem_solving || 0)
      ) / 3 : 0;

      return {
        ...session,
        knowledge_gained: knowledgeGained
      };
    });

    const monthlyData = processMonthlyData(processedData, startDate, endDate);
    setMonthlyData(monthlyData);
  };

  const fetchProductivityData = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('study_sessions')
      .select('*')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching productivity data:', error);
      return;
    }

    const processedData = processProductivityData(data);
    setProductivityData(processedData);
  };

  const fetchWeeklyData = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('study_sessions')
      .select('*')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching weekly data:', error);
      return;
    }

    const processedData = processWeeklyData(data);
    setWeeklyData(processedData);
  };

  const fetchFocusData = async () => {
    if (!user) return;
    
    const { data, error } = await supabase
      .from('study_sessions')
      .select('*')
      .eq('user_id', user.id);

    if (error) {
      console.error('Error fetching focus data:', error);
      return;
    }

    const processedData = processFocusData(data);
    setFocusData(processedData);
  };

  const fetchStreakData = async () => {
    if (!user) return;
    
    try {
      const processedData = await processStreakData(user.id);
      if (processedData && typeof processedData === 'object') {
        setStreakData(processedData);
      } else {
        setStreakData(null);
      }
    } catch (error) {
      console.error('Error fetching streak data:', error);
      setStreakData(null);
    }
  };

  const fetchTopicData = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('topics')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setTopicData(data || []);
    } catch (error) {
      console.error('Error fetching topic data with ratings:', error);
    }
  };

  const fetchLearningPathData = async () => {
    if (!user || topicData.length === 0) return;
    
    console.log('Raw topic data:', topicData);
    
    // Filter and process topics
    const processedLearningPath = topicData
      .filter(topic => {
        // Include topics that are:
        // 1. Currently in progress or reviewing
        // 2. Not started (planned)
        // 3. Recently mastered (within last 30 days)
        const isActive = topic.status === 'in_progress' || topic.status === 'reviewing';
        const isPlanned = topic.status === 'not_started' && topic.end_date && new Date(topic.end_date) > new Date();
        const isRecentlyMastered = topic.status === 'mastered' && 
          topic.end_date && 
          (new Date() - new Date(topic.end_date)) <= (30 * 24 * 60 * 60 * 1000);

        console.log('Topic:', topic.name, {
          status: topic.status,
          isActive,
          isPlanned,
          isRecentlyMastered
        });

        return isActive || isPlanned || isRecentlyMastered;
      })
      .map(topic => {
        const theoretical = topic.theoretical || 0;
        const practical = topic.practical || 0;
        const problemSolving = topic.problem_solving || 0;
        const recentPractice = topic.recent_practice || 0;
        
        // Calculate average progress (0-100)
        const progress = Math.round(
          ((theoretical + practical + problemSolving + recentPractice) / 20) * 100
        );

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
          isRecentlyMastered: topic.status === 'mastered' && 
            topic.end_date && 
            (new Date() - new Date(topic.end_date)) <= (30 * 24 * 60 * 60 * 1000)
        };
      })
      .sort((a, b) => {
        const statusOrder = { 'in_progress': 0, 'reviewing': 1, 'not_started': 2, 'mastered': 3 };
        const statusDiff = statusOrder[a.status] - statusOrder[b.status];
        if (statusDiff !== 0) return statusDiff;
        return new Date(a.startDate) - new Date(b.startDate);
      });

    console.log('Processed learning path:', processedLearningPath);
    setLearningPathData(processedLearningPath);
  };

  const fetchTopicDistributionData = async () => {
    if (!user || topicData.length === 0) return;
    const dummyTopicDistribution = generateDummyTopicDistributionData();
    setTopicDistributionData(dummyTopicDistribution);
  };

  const fetchGoalsData = async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase
        .from('study_goals')
        .select('*')
        .eq('user_id', user.id);

      if (error) throw error;
      setGoalsData(data || []);
    } catch (error) {
      console.error('Error fetching goals data:', error);
    }
  };

  const handleMonthChange = (delta) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(newMonth.getMonth() + delta);
    setCurrentMonth(newMonth);
  };

  if (loading) {
    return (
      <div className="p-2 sm:p-8 pt-24">
        <div className="text-white">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="p-2 sm:p-8  pt-24 min-h-screen bg-black">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white">Analytics</h1>
          <p className="text-white mt-2">
            Gain insights into your study patterns and optimize your learning journey
          </p>
        </div>

        <div className="space-y-4 bg-black">
          {/* Time Analysis Section */}
          <Accordion 
            expanded={expandedSection === 'time-analysis'}
            onChange={(_, isExpanded) => {
              setExpandedSection(isExpanded ? 'time-analysis' : '');
              if (isExpanded) {
                window.location.hash = 'time-analysis';
              }
            }}
            sx={{
              backgroundColor: 'transparent',
              '&:before': {
                display: 'none',
              },
              '& .MuiAccordionSummary-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '8px 8px 0 0',
                '&:hover': {
                  backgroundColor: '#151515',
                },
              },
              '& .MuiAccordionDetails-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '0 0 8px 8px',
              },
            }}
          >
            <AccordionSummary
              expandIcon={<IconChevronDown className="text-white" />}
              id="time-analysis"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <IconTimeDuration30 className="text-white w-6 h-6" />
                  <Typography className="text-white text-xl font-semibold">Time Analysis</Typography>
                </div>
                <Typography className="text-gray-400 text-sm ml-9">
                  Track your study time, breaks, and focus patterns throughout the day
                </Typography>
              </div>
            </AccordionSummary>
            <AccordionDetails>
              <StudyTrends 
                data={monthlyData} 
                currentMonth={currentMonth} 
                onMonthChange={handleMonthChange} 
              />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ProductivityInsights data={productivityData} />
                <WeeklyPatterns data={weeklyData} />
              </div>
              <FocusMetrics data={focusData} />
            </AccordionDetails>
          </Accordion>

          {/* Streak & Consistency Section */}
          <Accordion
            expanded={expandedSection === 'streak-consistency'}
            onChange={(_, isExpanded) => {
              setExpandedSection(isExpanded ? 'streak-consistency' : '');
              if (isExpanded) {
                window.location.hash = 'streak-consistency';
              }
            }}
            sx={{
              backgroundColor: 'transparent',
              '&:before': {
                display: 'none',
              },
              '& .MuiAccordionSummary-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '8px 8px 0 0',
                '&:hover': {
                  backgroundColor: '#151515',
                },
              },
              '& .MuiAccordionDetails-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '0 0 8px 8px',
              },
            }}
          >
            <AccordionSummary
              expandIcon={<IconChevronDown className="text-white" />}
              id="streak-consistency"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <IconFlame className="text-white w-6 h-6" />
                  <Typography className="text-white text-xl font-semibold">Streak & Consistency</Typography>
                </div>
                <Typography className="text-gray-400 text-sm ml-9">
                  Monitor your study habits and maintain your momentum with streak tracking
                </Typography>
              </div>
            </AccordionSummary>
            <AccordionDetails>
              {streakData && typeof streakData === 'object' && streakData.streakHistory ? (
                <StreakAnalytics streakData={streakData} />
              ) : (
                <div className="text-white text-center py-4">
                  No streak data available. Start studying to track your streaks!
                </div>
              )}
            </AccordionDetails>
          </Accordion>

          {/* Learning Efficiency Section */}
          <Accordion
            expanded={expandedSection === 'learning-efficiency'}
            onChange={(_, isExpanded) => {
              setExpandedSection(isExpanded ? 'learning-efficiency' : '');
              if (isExpanded) {
                window.location.hash = 'learning-efficiency';
              }
            }}
            sx={{
              backgroundColor: 'transparent',
              '&:before': {
                display: 'none',
              },
              '& .MuiAccordionSummary-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '8px 8px 0 0',
                '&:hover': {
                  backgroundColor: '#151515',
                },
              },
              '& .MuiAccordionDetails-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '0 0 8px 8px',
              },
            }}
          >
            <AccordionSummary
              expandIcon={<IconChevronDown className="text-white" />}
              id="learning-efficiency"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <IconBrain className="text-white w-6 h-6" />
                  <Typography className="text-white text-xl font-semibold">Learning Efficiency</Typography>
                </div>
                <Typography className="text-gray-400 text-sm ml-9">
                  Track how effectively youre learning and optimize your study sessions
                </Typography>
              </div>
            </AccordionSummary>
            <AccordionDetails>
              <LearningEfficiency data={monthlyData} />
            </AccordionDetails>
          </Accordion>

          {/* Topic Analysis Section */}
          <Accordion
            expanded={expandedSection === 'topic-analysis'}
            onChange={(_, isExpanded) => {
              setExpandedSection(isExpanded ? 'topic-analysis' : '');
              if (isExpanded) {
                window.location.hash = 'topic-analysis';
              }
            }}
            sx={{
              backgroundColor: 'transparent',
              '&:before': {
                display: 'none',
              },
              '& .MuiAccordionSummary-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '8px 8px 0 0',
                '&:hover': {
                  backgroundColor: '#151515',
                },
              },
              '& .MuiAccordionDetails-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '0 0 8px 8px',
              },
            }}
          >
            <AccordionSummary
              expandIcon={<IconChevronDown className="text-white" />}
              id="topic-analysis"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <IconBook className="text-white w-6 h-6" />
                  <Typography className="text-white text-xl font-semibold">Topic Analysis</Typography>
                </div>
                <Typography className="text-gray-400 text-sm ml-9">
                  Deep insights into your learning progress and topic mastery
                </Typography>
              </div>
            </AccordionSummary>
            <AccordionDetails className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <TopicDistribution data={topicDistributionData} />
                <TopicKnowledge data={topicData} />
              </div>
              <LearningPath data={learningPathData} />
              <AdvancedTopicAnalysis data={topicData} />
            </AccordionDetails>
          </Accordion>

          {/* Goal Analysis Section */}
          <Accordion
            expanded={expandedSection === 'goal-analysis'}
            onChange={(_, isExpanded) => {
              setExpandedSection(isExpanded ? 'goal-analysis' : '');
              if (isExpanded) {
                window.location.hash = 'goal-analysis';
              }
            }}
            sx={{
              backgroundColor: 'transparent',
              '&:before': {
                display: 'none',
              },
              '& .MuiAccordionSummary-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '8px 8px 0 0',
                '&:hover': {
                  backgroundColor: '#151515',
                },
              },
              '& .MuiAccordionDetails-root': {
                backgroundColor: '#0a0a0a',
                borderRadius: '0 0 8px 8px',
              },
            }}
          >
            <AccordionSummary
              expandIcon={<IconChevronDown className="text-white" />}
              id="goal-analysis"
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-3">
                  <IconTarget className="text-white w-6 h-6" />
                  <Typography className="text-white text-xl font-semibold">Goal Analysis</Typography>
                </div>
                <Typography className="text-gray-400 text-sm ml-9">
                  Visualize your study goals and track your progress
                </Typography>
              </div>
            </AccordionSummary>
            <AccordionDetails>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <GoalCompletionRate goals={goalsData} />
                <GoalTypeDistribution goals={goalsData} />
                <AverageCompletionTime goals={goalsData} />
                <StreakAnalysis goals={goalsData} />
              </div>
              <GoalAnalytics goalsData={goalsData} />
            </AccordionDetails>
          </Accordion>
        </div>
      </div>
    </div>
  );
}

// Data processing functions
const processMonthlyData = (data, startDate, endDate) => {
  const dailyData = {};
  
  // Initialize all days in the month
  for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    dailyData[dateStr] = { date: dateStr, total_hours: 0 };
  }

  // Aggregate study hours for each day
  data.forEach(session => {
    const date = new Date(session.start_time).toISOString().split('T')[0];
    if (dailyData[date]) {
      dailyData[date].total_hours += session.duration / 3600; // Convert seconds to hours
    }
  });

  // Convert to array and calculate trend
  const result = Object.values(dailyData);
  const trend = calculateTrend(result.map(d => d.total_hours));
  result.forEach((day, i) => {
    day.trend = trend[i];
  });

  return result;
};

const processProductivityData = (data) => {
  const totalStudyTime = data.reduce((acc, session) => acc + session.duration, 0);
  const totalBreakTime = data.reduce((acc, session) => acc + (session.break_duration || 0), 0);
  const completedTasks = data.filter(session => session.completed).length;
  const incompleteTasks = data.length - completedTasks;

  return {
    productivity: [
      { name: 'Study Time', value: totalStudyTime },
      { name: 'Break Time', value: totalBreakTime }
    ],
    completion: [
      { name: 'Completed', value: completedTasks },
      { name: 'Incomplete', value: incompleteTasks }
    ]
  };
};

const processWeeklyData = (data) => {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const weeklyHours = days.map(day => ({ day, hours: 0 }));

  data.forEach(session => {
    const day = new Date(session.start_time).getDay();
    weeklyHours[day].hours += session.duration / 3600;
  });

  return weeklyHours;
};

const processFocusData = (data) => {
  const hourlyFocus = Array.from({ length: 24 }, (_, i) => ({
    time: `${i}:00`,
    focus: 0,
    count: 0
  }));

  data.forEach(session => {
    const hour = new Date(session.start_time).getHours();
    hourlyFocus[hour].focus += session.focus_score || 0.5;
    hourlyFocus[hour].count++;
  });

  return hourlyFocus.map(hour => ({
    time: hour.time,
    focus: hour.count > 0 ? hour.focus / hour.count : 0.5
  }));
};

const processStreakData = async (userId) => {
  const { data, error } = await supabase
    .from('study_sessions')
    .select('start_time')
    .eq('user_id', userId)
    .order('start_time', { ascending: true });

  if (error) {
    console.error('Error fetching streak data:', error);
    return null;
  }

  const dates = new Set(data.map(session => 
    new Date(session.start_time).toISOString().split('T')[0]
  ));

  const today = new Date();
  const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const streakHistory = [];
  let currentStreak = 0;
  let longestStreak = 0;
  let totalStreakDays = 0;

  for (let d = new Date(lastMonth); d <= today; d.setDate(d.getDate() + 1)) {
    const dateStr = d.toISOString().split('T')[0];
    const studied = dates.has(dateStr);
    
    if (studied) {
      currentStreak++;
      totalStreakDays++;
      longestStreak = Math.max(longestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }

    streakHistory.push({
      date: dateStr,
      currentStreak,
      longestStreak,
      totalStreakDays
    });
  }

  return {
    currentStreak,
    longestStreak,
    totalStreakDays,
    streakHistory,
    averageStreakLength: totalStreakDays / (currentStreak === 0 ? 1 : currentStreak)
  };
};

const calculateTrend = (values) => {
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

const processTopicDataForKnowledge = (topics) => {
  if (!topics || topics.length === 0) return [];
  return topics.map(topic => {
    const theoretical = topic.theoretical != null ? topic.theoretical : 0;
    const practical = topic.practical != null ? topic.practical : 0;
    const problemSolving = topic.problem_solving != null ? topic.problem_solving : 0;

    const ratings = [theoretical, practical, problemSolving];
    const validRatings = ratings.filter(r => r > 0);

    const averageRating = validRatings.length > 0 
      ? validRatings.reduce((sum, r) => sum + r, 0) / validRatings.length 
      : 0;

    return {
      name: topic.name,
      rating: averageRating,
      theoretical: theoretical,
      practical: practical,
      problemSolving: problemSolving,
      recentPractical: topic.recent_practical,
    };
  }).sort((a, b) => b.rating - a.rating);
};

const generateDummyTopicDistributionData = () => {
  return [
    {
      name: 'Mathematics',
      studyTime: 7200, // 2 hours
      sessions: 4
    },
    {
      name: 'Physics',
      studyTime: 5400, // 1.5 hours
      sessions: 3
    },
    {
      name: 'Computer Science',
      studyTime: 10800, // 3 hours
      sessions: 6
    },
    {
      name: 'Chemistry',
      studyTime: 3600, // 1 hour
      sessions: 2
    }
  ];
};

const GoalCompletionRate = ({ goals }) => {
  const completedGoals = goals.filter(goal => goal.goal_status === 'completed').length;
  const totalGoals = goals.length;
  const completionRate = totalGoals > 0 ? (completedGoals / totalGoals) * 100 : 0;

  return (
    <div className="bg-mbg-2 p-6 rounded-lg">
      <h3 className="text-xl font-semibold text-white mb-4">Goal Completion Rate</h3>
      <div className="flex items-center justify-center">
        <div className="relative w-48 h-48">
          <CircularProgress
            variant="determinate"
            value={completionRate}
            size={192}
            thickness={4}
            sx={{
              color: '#CEABAB',
              '& .MuiCircularProgress-circle': {
                strokeLinecap: 'round',
              },
            }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-3xl font-bold text-white">{Math.round(completionRate)}%</span>
          </div>
        </div>
      </div>
      <div className="mt-4 text-center text-acc-2">
        {completedGoals} of {totalGoals} goals completed
      </div>
    </div>
  );
};

const GoalTypeDistribution = ({ goals }) => {
  const goalTypes = goals.reduce((acc, goal) => {
    acc[goal.goal_type] = (acc[goal.goal_type] || 0) + 1;
    return acc;
  }, {});

  const data = Object.entries(goalTypes).map(([type, count]) => ({
    name: type.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
    value: count
  }));

  const COLORS = ['#CEABAB', '#FFB6C1', '#FFC0CB', '#FFDAB9', '#FFE4E1', '#F0F8FF'];

  return (
    <div className="bg-black p-6 rounded-lg">
      <h3 className="text-xl font-semibold text-white mb-4">Goal Type Distribution</h3>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const AverageCompletionTime = ({ goals }) => {
  const completedGoals = goals.filter(goal => goal.goal_status === 'completed');
  
  const averageDays = completedGoals.reduce((acc, goal) => {
    const start = new Date(goal.start_date);
    const end = new Date(goal.end_date);
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
    return acc + days;
  }, 0) / (completedGoals.length || 1);

  return (
    <div className="bg-black p-6 rounded-lg">
      <h3 className="text-xl font-semibold text-white mb-4">Average Goal Completion Time</h3>
      <div className="flex items-center justify-center">
        <div className="text-4xl font-bold text-white">{Math.round(averageDays)}</div>
        <div className="ml-2 text-acc-2">days</div>
      </div>
      <div className="mt-4 text-center text-acc-2">
        Based on {completedGoals.length} completed goals
      </div>
    </div>
  );
};

const StreakAnalysis = ({ goals }) => {
  const streakGoals = goals.filter(goal => goal.goal_type === 'streak');
  const currentStreaks = streakGoals.map(goal => ({
    title: goal.title,
    current: goal.current_value,
    target: goal.streak_target
  }));

  return (
    <div className="bg-black p-6 rounded-lg">
      <h3 className="text-xl font-semibold text-white mb-4">Current Streaks</h3>
      <div className="space-y-4">
        {currentStreaks.map((streak, index) => (
          <div key={index} className="flex items-center justify-between">
            <span className="text-white">{streak.title}</span>
            <div className="flex items-center">
              <span className="text-acc-2 mr-2">{streak.current}/{streak.target}</span>
              <div className="w-32 h-2 bg-black rounded-full">
                <div
                  className="h-full bg-pink rounded-full"
                  style={{ width: `${(streak.current / streak.target) * 100}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

