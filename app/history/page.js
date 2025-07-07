"use client";
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { useTopics } from '@/lib/hooks/useTopics';
import SessionFilters from '@/components/history/SessionFilters';
import SessionHistoryTable from '@/components/history/SessionHistoryTable';
import ProtectedRoute from '@/components/ProtectedRoute';
import { fetchSessionHistory } from '@/lib/utils/fetching';

export default function SessionHistoryPage() {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [filters, setFilters] = useState({});
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const loadSessions = async ({ page: pageIndex = page, reset = false } = {}) => {
    if (!user) return;
    setLoading(true);
    const params = {
      ...filters,
      startDate: filters.startDate ? new Date(filters.startDate) : undefined,
      endDate: filters.endDate ? new Date(filters.endDate) : undefined,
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
            <button
              onClick={loadMore}
              className="mt-4 px-4 py-2 bg-black-2 text-white rounded border border-theme hover:bg-black-3"
            >
              Load More
            </button>
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}