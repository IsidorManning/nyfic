"use client"
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import {
  fetchMonthlyData,
  fetchMonthlyStudyTime,
  fetchProductivityData,
  fetchWeeklyData,
  fetchFocusData,
  fetchStreakData,
  fetchTopicData,
  fetchLearningPathData,
  fetchTopicDistributionData,
  fetchGoalsData,
  fetchEfficiencyMetrics,
} from '@/lib/utils/analyticsUtils';
import { 
  IconTarget,
  IconBrain,
  IconChevronDown,
  IconFlame,
  IconTimeDuration30,
  IconBook
} from '@tabler/icons-react';
import { Accordion, AccordionSummary, AccordionDetails, Typography, Switch, FormControlLabel }  from '@mui/material';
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
import GoalCompletionRate from '@/components/analytics/GoalCompletionRate';
import GoalTypeDistribution from '@/components/analytics/GoalTypeDistribution';
import AverageCompletionTime from '@/components/analytics/AverageCompletionTime';
import StreakAnalysis from '@/components/analytics/StreakAnalysis';
import EfficiencyMetrics from '@/components/analytics/EfficiencyMetrics';

import {
  generateDummyStudyTrendsData,
  generateDummyProductivityData,
  generateDummyWeeklyData,
  generateDummyFocusData,
  generateDummyStreakData,
  generateDummyTopics,
  generateDummySessions,
  generateDummyGoalsData,
  generateDummyTopicDistribution,
  generateDummyLearningPathData,
} from '@/lib/utils/dummyAnalyticsData';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [monthlyData, setMonthlyData] = useState([]);
  const [timeSpentThisMonth, settimeSpentThisMonth] = useState([]);
  const [productivityData, setProductivityData] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [focusData, setFocusData] = useState([]);
  const [streakData, setStreakData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [topicData, setTopicData] = useState([]);
  const [learningPathData, setLearningPathData] = useState([]);
  const [topicDistributionData, setTopicDistributionData] = useState([]);
  const [goalsData, setGoalsData] = useState([]);
  const [efficiencyMetrics, setEfficiencyMetrics] = useState(null);
  const [expandedSection, setExpandedSection] = useState('time-analysis');
  const [useDummyData, setUseDummyData] = useState(false);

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
        if (useDummyData) {
          const sessions = generateDummySessions(currentMonth);
          setMonthlyData(sessions);
          settimeSpentThisMonth(generateDummyStudyTrendsData(currentMonth));
          setProductivityData(generateDummyProductivityData());
          setWeeklyData(generateDummyWeeklyData());
          setFocusData(generateDummyFocusData());
          setStreakData(generateDummyStreakData());
          const topics = generateDummyTopics();
          setTopicData(topics);
          setTopicDistributionData(generateDummyTopicDistribution());
          setGoalsData(generateDummyGoalsData());
          setLearningPathData(generateDummyLearningPathData());
        } else {
          if (!user) return;
          const uid = user.id;

          const monthly = await fetchMonthlyData(uid, currentMonth);
          setMonthlyData(monthly);

          const timeStudiedThisMonth = await fetchMonthlyStudyTime(uid, currentMonth);
          settimeSpentThisMonth(timeStudiedThisMonth);

          const productivity = await fetchProductivityData(uid);
          setProductivityData(productivity);

          const weekly = await fetchWeeklyData(uid);
          setWeeklyData(weekly);

          const focus = await fetchFocusData(uid);
          setFocusData(focus);

          const streak = await fetchStreakData(uid);
          setStreakData(streak);

          const topics = await fetchTopicData(uid);
          setTopicData(topics);

          const efficiency = await fetchEfficiencyMetrics(uid);
          setEfficiencyMetrics(efficiency);

          const topicDist = await fetchTopicDistributionData(uid, topics);
          setTopicDistributionData(topicDist);

          const goals = await fetchGoalsData(uid);
          setGoalsData(goals);

          const learningPath = fetchLearningPathData(topics);
          setLearningPathData(learningPath);
        }
      } catch (error) {
        console.error('Error loading analytics data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [currentMonth, user, useDummyData]);

  useEffect(() => {
    if (topicData.length > 0) {
      console.log('Topic data changed, updating learning path...');
      const lp = fetchLearningPathData(topicData);
      setLearningPathData(lp);
    }
  }, [topicData]);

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
          <FormControlLabel
            control={
              <Switch
                checked={useDummyData}
                onChange={(e) => setUseDummyData(e.target.checked)}
                sx={{
                  '& .MuiSwitch-switchBase.Mui-checked': {
                    color: '#CEABB1',
                    '& + .MuiSwitch-track': { backgroundColor: '#CEABB1' },
                  },
                }}
              />
            }
            label={<Typography className="text-white text-sm">Use Dummy Data!</Typography>}
          />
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
                data={timeSpentThisMonth} 
                currentMonth={currentMonth} 
                onMonthChange={handleMonthChange} 
              />
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ProductivityInsights productivityData={productivityData} />                
                <WeeklyPatterns data={weeklyData} />
              </div>
              <FocusMetrics data={focusData} />
              <EfficiencyMetrics data={efficiencyMetrics} />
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