import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useDemoData } from '@/lib/demo/DemoDataContext';

const supabase = createBrowserSupabase();

export const EMPTY_DASHBOARD_STATE = {
  totalStudyTime: 0,
  totalSessions: 0,
  totalTopics: 0,
  studyData: [],
  todayStudyTime: 0,
  currentStreak: 0,
  longestStreak: 0,
  streakHistory: [],
  freezeSummary: null,
  plan: '',
  quickStartSeed: null,
};

export const useDashboardData = (initialData = null) => {
  const { user } = useAuth();
  const demoData = useDemoData();
  const demoDashboard = demoData?.dashboardData ?? null;
  const [state, setState] = useState(
    () => initialData ?? demoDashboard ?? EMPTY_DASHBOARD_STATE,
  );

  useEffect(() => {
    if (initialData) {
      setState(initialData);
    } else if (demoDashboard) {
      setState(demoDashboard);
    }
  }, [initialData, demoDashboard]);

  useEffect(() => {
    if (!user || initialData || demoDashboard) return;

    const fetchUserData = async () => {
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

        const studyDays = Array.isArray(payload.study_days) ? payload.study_days : [];
        setState({
          totalStudyTime: Number(payload.total_study_seconds ?? 0),
          totalSessions: Number(payload.total_sessions ?? 0),
          totalTopics: Number(payload.total_topics ?? 0),
          studyData: studyDays.map((entry) => ({
            date: entry.date,
            total_seconds: Number(entry.total_seconds ?? 0),
          })),
          todayStudyTime: Number(payload.today_seconds ?? 0),
          currentStreak: Number(payload.streak?.currentStreak ?? 0),
          longestStreak: Number(payload.streak?.longestStreak ?? 0),
          streakHistory: Array.isArray(payload.streak?.streakHistory)
            ? payload.streak.streakHistory
            : [],
          freezeSummary: payload.streak?.freezeSummary ?? null,
          plan: payload.plan ?? '',
          quickStartSeed: payload.quick_start_seed ?? null,
        });
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      }
    };

    void fetchUserData();
  }, [user, initialData, demoDashboard]);

  return {
    user,
    ...state,
  };
};

export default useDashboardData;
