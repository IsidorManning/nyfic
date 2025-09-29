import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { fetchStreakData } from '@/lib/utils/analyticsUtils';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { toLocalDayKey } from '@/lib/utils/time';

const supabase = createBrowserSupabase();
/**
 * useDashboardData hook
 *
 * Handles fetching and aggregating dashboard-related data including:
 * - User plan
 * - Study session totals and aggregation by date
 * - Topic counts
 * - Study streak information
 */
export const useDashboardData = () => {
  const { user } = useAuth();
  const [totalStudyTime, setTotalStudyTime] = useState(0);
  const [totalSessions, setTotalSessions] = useState(0);
  const [totalTopics, setTotalTopics] = useState(0);
  const [studyData, setStudyData] = useState([]);
  const [todayStudyTime, setTodayStudyTime] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [streakHistory, setStreakHistory] = useState([]);
  const [freezeSummary, setFreezeSummary] = useState(null);
  const [plan, setPlan] = useState('');

  useEffect(() => {
    const fetchPlan = async () => {
      if (!user) return;
      const p = await getUserPlan(user.id);
      setPlan(p);
    };
    fetchPlan();
  }, [user]);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) return;

      try {
        // Fetch total study time
        const { data: sessions, error: sessionsError } = await supabase
          .from('study_sessions')
          .select('total_seconds, start_time')
          .eq('user_id', user.id);

        if (sessionsError) throw sessionsError;

        // Calculate total study time
        const total = sessions.reduce(
          (sum, session) =>
            session.start_time ? sum + (session.total_seconds || 0) : sum,
          0
        );
        setTotalStudyTime(total);
        setTotalSessions(sessions.length);

        // Aggregate study data by date
        const studyDataByDate = sessions.reduce((acc, session) => {
          if (!session.start_time) {
            return acc;
          }
          const date = toLocalDayKey(session.start_time);
          if (!acc[date]) {
            acc[date] = { date, total_seconds: 0 };
          }
          acc[date].total_seconds += session.total_seconds || 0;
          return acc;
        }, {});

        const processedStudyData = Object.values(studyDataByDate).sort((a, b) =>
          new Date(a.date) - new Date(b.date)
        );
        setStudyData(processedStudyData);

        const todayKey = toLocalDayKey(new Date());
        setTodayStudyTime(studyDataByDate[todayKey]?.total_seconds || 0);

        // Fetch topic count
        const { data: topics, error: topicsError } = await supabase
          .from('topics')
          .select('id')
          .eq('user_id', user.id);
        if (topicsError) throw topicsError;
        setTotalTopics(topics.length);

        // Fetch streak data
        const streakData = await fetchStreakData(user.id);
        setCurrentStreak(streakData?.currentStreak || 0);
        setLongestStreak(streakData?.longestStreak || 0);
        setStreakHistory(streakData?.streakHistory || []);
        setFreezeSummary(streakData?.freezeSummary ?? null);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };

    fetchUserData();
  }, [user]);

  return {
    user,
    totalStudyTime,
    totalSessions,
    totalTopics,
    studyData,
    todayStudyTime,
    currentStreak,
    longestStreak,
    streakHistory,
    freezeSummary,
    plan,
  };
};

export default useDashboardData;
