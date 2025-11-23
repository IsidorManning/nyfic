import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { fetchStreakData } from '@/lib/utils/fetching/streakFetchers';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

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
        const timezone =
          typeof Intl !== 'undefined'
            ? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC'
            : 'UTC';
        const { data, error } = await supabase.rpc('get_dashboard_metrics', {
          p_timezone: timezone,
        });
        if (error) throw error;
        const payload = Array.isArray(data) ? data[0] : data;
        if (!payload) return;

        setTotalStudyTime(Number(payload.total_study_seconds ?? 0));
        setTotalSessions(Number(payload.total_sessions ?? 0));
        setTotalTopics(Number(payload.total_topics ?? 0));
        setTodayStudyTime(Number(payload.today_seconds ?? 0));
        setPlan(payload.plan ?? '');

        const studyDays = Array.isArray(payload.study_days)
          ? payload.study_days
          : [];
        setStudyData(
          studyDays.map((entry) => ({
            date: entry.date,
            total_seconds: Number(entry.total_seconds ?? 0),
          })),
        );

        const streakData = payload.streak ?? null;
        setCurrentStreak(Number(streakData?.currentStreak ?? 0));
        setLongestStreak(Number(streakData?.longestStreak ?? 0));
        setStreakHistory(
          Array.isArray(streakData?.streakHistory) ? streakData.streakHistory : [],
        );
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
