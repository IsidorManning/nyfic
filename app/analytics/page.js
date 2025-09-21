"use client"
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import {
  fetchMonthlyData,
  fetchMonthlyStudyTime,
  fetchProductivityData,
  fetchWeeklyData,
  fetchFocusData,
  fetchTopicData,
  fetchTopicDistributionData,
  fetchGoalsData,
  fetchEfficiencyMetrics,
  fetchAddedTimeData,
  fetchMonthlySessions,
  fetchAIUsage,
} from '@/lib/utils/fetching/analyticsFetchers';
import { fetchStreakData } from '@/lib/utils/fetching/streakFetchers';
import { fetchLearningPathData } from '@/lib/utils/processing';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import {
  fetchFlashcardSets,
  fetchFlashcards,
  fetchQuizAttempts,
} from '@/lib/utils/flashcardUtils';
import {
  IconTarget,
  IconBrain,
  IconFlame,
  IconTimeDuration30,
  IconBook
} from '@tabler/icons-react';
import CustomAccordion from '@/components/CustomAccordion';
import StudyTrends from '@/components/analytics/StudyTrends';
import ProductivityInsights from '@/components/analytics/ProductivityInsights';
import WeeklyPatterns from '@/components/analytics/WeeklyPatterns';
import FocusMetrics from '@/components/analytics/FocusMetrics';
import StreakAnalytics from '@/components/analytics/StreakAnalytics';
import LearningPath from '@/components/analytics/LearningPath';
import TopicDistribution from '@/components/analytics/TopicDistribution';
import TopicKnowledge from '@/components/analytics/TopicKnowledge';
import LearningEfficiency from '@/components/analytics/LearningEfficiency';
import GoalAnalytics from '@/components/analytics/GoalAnalytics';
import AdvancedTopicAnalysis from '@/components/analytics/AdvancedTopicAnalysis';
import GoalCompletionRate from '@/components/analytics/GoalCompletionRate';
import GoalTypeDistribution from '@/components/analytics/GoalTypeDistribution';
import AverageCompletionTime from '@/components/analytics/AverageCompletionTime';
import StreakAnalysis from '@/components/analytics/StreakAnalysis';
import EfficiencyMetrics from '@/components/analytics/EfficiencyMetrics';
import AddedTimeAnalytics from '@/components/analytics/AddedTimeAnalytics';
import AIUsageAnalytics from '@/components/analytics/AIUsageAnalytics';
import FlashcardOverview from '@/components/analytics/FlashcardOverview';
import QuizAnalytics from '@/components/analytics/QuizAnalytics';
import UpgradeNotice from '@/components/UpgradeNotice';
import { LoadingIndicator } from '@/components/ui';
import NewPing from '@/components/NewPing';

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [monthlyData, setMonthlyData] = useState([]);
  const [timeSpentThisMonth, settimeSpentThisMonth] = useState([]);
  const [productivityData, setProductivityData] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [focusData, setFocusData] = useState([]);
  const [addedTimeData, setAddedTimeData] = useState(null);
  const [streakData, setStreakData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [topicData, setTopicData] = useState([]);
  const [learningPathData, setLearningPathData] = useState([]);
  const [topicDistributionData, setTopicDistributionData] = useState([]);
  const [goalsData, setGoalsData] = useState([]);
  const [efficiencyMetrics, setEfficiencyMetrics] = useState(null);
  const [monthlySessions, setMonthlySessions] = useState([]);
  const [expandedSection, setExpandedSection] = useState('time-analysis');
  const [aiUsage, setAIUsage] = useState(null);
  const [flashcardSets, setFlashcardSets] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [quizAttempts, setQuizAttempts] = useState([]);
  const [plan, setPlan] = useState('free');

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
    const fetchPlan = async () => {
      if (!user) return;
      const p = await getUserPlan(user.id);
      setPlan(p);
    };
    fetchPlan();
  }, [user]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        if (!user) return;
        const uid = user.id;

        const monthly = await fetchMonthlyData(uid, currentMonth);
        setMonthlyData(monthly);

        const rawSessions = await fetchMonthlySessions(uid, currentMonth);
        setMonthlySessions(rawSessions);

        const timeStudiedThisMonth = await fetchMonthlyStudyTime(uid, currentMonth);
        settimeSpentThisMonth(timeStudiedThisMonth);

        const productivity = await fetchProductivityData(uid);
        setProductivityData(productivity);

        const weekly = await fetchWeeklyData(uid);
        setWeeklyData(weekly);

        const focus = await fetchFocusData(uid);
        setFocusData(focus);

        const addedTime = await fetchAddedTimeData(uid);
        setAddedTimeData(addedTime);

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

        const ai = await fetchAIUsage(uid);
        setAIUsage(ai);

        const setsRes = await fetchFlashcardSets(uid);
        const sets = setsRes.data || setsRes || [];
        setFlashcardSets(sets);
        const allCards = [];
        for (const set of sets) {
          const { data } = await fetchFlashcards(set.id);
          if (Array.isArray(data)) allCards.push(...data);
        }
        setFlashcards(allCards);

        const attemptsRes = await fetchQuizAttempts(uid);
        setQuizAttempts(attemptsRes.data || attemptsRes || []);
      } catch (error) {
        console.error('Error loading analytics data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [currentMonth, user]);

  useEffect(() => {
    if (topicData.length > 0) {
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
        <LoadingIndicator radius={30} dotSize={10} />
      </div>
    );
  }
  return (
    <div className="p-2 sm:p-8  pt-24 min-h-screen bg-black">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white">Analytics</h1>
          <p className="text-white/60 text-sm sm:text-base mt-2">
            Gain insights into your study patterns and optimize your learning journey.
          </p>
        </div>
        <div className="space-y-4 bg-black">
          {/* Time Analysis Section */}
          <CustomAccordion
            id="time-analysis"
            title="Time Analysis"
            subtitle="Track your study time, breaks, and focus patterns throughout the day"
            icon={IconTimeDuration30}
            expandedSection={expandedSection}
            setExpandedSection={setExpandedSection}
          >
            <StudyTrends
              data={timeSpentThisMonth}
              currentMonth={currentMonth}
              onMonthChange={handleMonthChange}
            />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <ProductivityInsights data={productivityData} />
              <WeeklyPatterns data={weeklyData} />
            </div>
            <FocusMetrics data={focusData} />

            <UpgradeNotice mode="block" plan={plan} title="Efficiency Metrics">
              <EfficiencyMetrics data={efficiencyMetrics} />
            </UpgradeNotice>
            <UpgradeNotice mode="block" plan={plan} title="Added Time Analytics">
              <AddedTimeAnalytics data={addedTimeData} />
            </UpgradeNotice>
          </CustomAccordion>

          {/* Streak & Consistency Section */}
          <CustomAccordion
            id="streak-consistency"
            title="Streak & Consistency"
            subtitle="Monitor your study habits and maintain your momentum with streak tracking"
            icon={IconFlame}
            expandedSection={expandedSection}
            setExpandedSection={setExpandedSection}
          >
            {streakData && typeof streakData === 'object' && streakData.streakHistory ? (
              <StreakAnalytics streakData={streakData} />
            ) : (
              <div className="text-white text-center py-4">
                No streak data available. Start studying to track your streaks!
              </div>
            )}
          </CustomAccordion>

          {/* Learning Efficiency Section */}
          <CustomAccordion
            id="learning-efficiency"
            title="Learning Efficiency"
            subtitle="Track how effectively youre learning and optimize your study sessions"
            icon={IconBrain}
            expandedSection={expandedSection}
            setExpandedSection={setExpandedSection}
          >
            <UpgradeNotice mode="block" plan={plan} title="Learning Efficiency">
              <LearningEfficiency
                sessions={monthlySessions}
                topics={topicData}
                currentMonth={currentMonth}
              />
            </UpgradeNotice>
          </CustomAccordion>

          {/* Topic Analysis Section */}
          <CustomAccordion
            id="topic-analysis"
            title="Topic Analysis"
            subtitle="Deep insights into your learning progress and topic mastery"
            icon={IconBook}
            expandedSection={expandedSection}
            setExpandedSection={setExpandedSection}
          >
            <TopicDistribution data={topicDistributionData} />
            <TopicKnowledge data={topicData} />
            <LearningPath data={learningPathData} />
            <UpgradeNotice mode="block" plan={plan} title="Advanced Topic Analysis">
              <AdvancedTopicAnalysis data={topicData} />
            </UpgradeNotice>
          </CustomAccordion>

          {/* Goal Analysis Section */}
          <CustomAccordion
            id="goal-analysis"
            title="Goal Analysis"
            subtitle="Visualize your study goals and track your progress"
            icon={IconTarget}
            expandedSection={expandedSection}
            setExpandedSection={setExpandedSection}
          >
            <UpgradeNotice mode="block" plan={plan} title="Goal Analytics">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <GoalCompletionRate goals={goalsData} />
                <GoalTypeDistribution goals={goalsData} />
                <AverageCompletionTime goals={goalsData} />
                <StreakAnalysis goals={goalsData} />
              </div>
              <GoalAnalytics goalsData={goalsData} />
            </UpgradeNotice>
          </CustomAccordion>

          {/* Flashcards & AI Section */}
          <div className='relative'>
            <NewPing />
            <CustomAccordion
              id="ai-flashcards"
              title="Flashcards & AI"
              subtitle="Insights into flashcard usage and quiz performance"
              icon={IconBrain}
              expandedSection={expandedSection}
              setExpandedSection={setExpandedSection}
            >

              <UpgradeNotice mode="block" plan={plan} title="AI Usage Analytics">
                <AIUsageAnalytics data={aiUsage} />
              </UpgradeNotice>
              <FlashcardOverview sets={flashcardSets} flashcards={flashcards} />
              <UpgradeNotice mode="block" plan={plan} title="Quiz Analytics">
                <QuizAnalytics attempts={quizAttempts} sets={flashcardSets} />
              </UpgradeNotice>
            </CustomAccordion>
          </div>

        </div>
      </div>
    </div>
  );
}