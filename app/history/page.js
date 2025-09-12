"use client";
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { useTopics } from '@/lib/hooks/useTopics';
import SessionFilters from '@/components/history/SessionFilters';
import SessionHistoryTable from '@/components/history/SessionHistoryTable';
import ProtectedRoute from '@/components/ProtectedRoute';
import { fetchSessionHistory } from '@/lib/utils/fetching/sessionFetchers';
import { CustomButton } from '@/components/ui';

export default function SessionHistoryPage() {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [filters, setFilters] = useState({ dateRange: 'last_week', pomodoroOnly: false });
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const computeDateRange = () => {
    const now = new Date();
    switch (filters.dateRange) {
      case 'last_week': {
        const start = new Date(now);
        start.setDate(now.getDate() - 7);
        return { startDate: start, endDate: now };
      }
      case 'last_month': {
        const start = new Date(now);
        start.setMonth(now.getMonth() - 1);
        return { startDate: start, endDate: now };
      }
      case 'last_6_months': {
        const start = new Date(now);
        start.setMonth(now.getMonth() - 6);
        return { startDate: start, endDate: now };
      }
      case 'last_year': {
        const start = new Date(now);
        start.setFullYear(now.getFullYear() - 1);
        return { startDate: start, endDate: now };
      }
      default:
        return { startDate: null, endDate: null };
    }
  };

  const loadSessions = async ({ page: pageIndex = page, reset = false } = {}) => {
    if (!user) return;
    setLoading(true);
    const { startDate, endDate } = computeDateRange();
    const params = {
      topicId: filters.topic_id || null,
      pomodoroOnly: filters.pomodoroOnly,
      startDate,
      endDate,
      limit: pageSize,
      offset: pageIndex * pageSize,
    };

    const data = await fetchSessionHistory(user.id, params);

    setSessions((prev) => {
      const merged = reset ? data : [...prev, ...data];
      const seen = new Set();
      return merged.filter((s) => {
        if (seen.has(s.id)) return false;
        seen.add(s.id);
        return true;
      });
    });
    setLoading(false);
  };

  useEffect(() => {
    setPage(0);
    loadSessions({ page: 0, reset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, filters]);

  const loadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    loadSessions({ page: nextPage });
  };

  return (
    <ProtectedRoute>
      <div className="p-8 bg-black pt-24 min-h-screen">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-4xl font-bold text-white mb-4">Session History</h1>
          <SessionFilters filters={filters} onChange={setFilters} topics={topics} />
          <SessionHistoryTable sessions={sessions} loading={loading} />
          {sessions.length >= (page + 1) * pageSize && (
            <CustomButton
              onClick={loadMore}
              sx={{
                marginTop: '16px',
              }}
            >
              Load More
            </CustomButton>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}