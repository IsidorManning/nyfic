"use client";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import SessionFilters from "@/components/history/SessionFilters";
import { CustomButton, CustomTextField } from "@/components/ui";
import { useAuth } from "@/lib/AuthContext";
import { fetchSessionHistory } from "@/lib/utils/fetching/sessionFetchers";
import { createBrowserSupabase } from "@/lib/supabase/browser";


const supabase = createBrowserSupabase();

type Props = {
  onSelect?: (id: string) => void;
  selectedId?: string | null;
  onDeleted?: (ids: string[]) => void;
};

const formatSeconds = (sec: number = 0) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
};

export default function SessionList({ onSelect, selectedId, onDeleted }: Props) {
  const { user } = useAuth();
  const [filters, setFilters] = useState<any>({ dateRange: 'last_week', pomodoroOnly: false });
  const [search, setSearch] = useState<string>("");
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [page, setPage] = useState<number>(0);
  const pageSize = 20;
  const [selected, setSelected] = useState<Set<string>>(new Set());


  const computeDateRange = useCallback(() => {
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
  }, [filters.dateRange]);

  const loadSessions = useCallback(async ({ pageIndex = page, reset = false } = {}) => {
    if (!user) return;
    setLoading(true);
    const { startDate, endDate } = computeDateRange();
    const params: any = {
      topicId: filters.topic_id || null,
      pomodoroOnly: filters.pomodoroOnly,
      startDate,
      endDate,
      search,
      limit: pageSize,
      offset: pageIndex * pageSize,
    };
    const data = await fetchSessionHistory(user.id, params);
    setSessions((prev) => (reset ? data : [...prev, ...data]));
    setLoading(false);
  }, [user, filters, search, page, computeDateRange]);

  useEffect(() => {
    setPage(0);
    loadSessions({ pageIndex: 0, reset: true });
  }, [loadSessions]);

  const toggleSelection = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
    onSelect?.(id);
  };

  const allVisibleSelected = sessions.length > 0 && sessions.every((s) => selected.has(s.id));
  const toggleSelectAll = () => {
    setSelected((prev) => {
      if (allVisibleSelected) return new Set();
      const next = new Set(prev);
      sessions.forEach((s) => next.add(s.id));
      return next;
    });
  };

  const handleDelete = async () => {
    const ids = Array.from(selected);
    if (!ids.length || !user) return;
    const confirmed = window.confirm(`This will permanently delete ${ids.length} session(s). This action cannot be undone. Continue?`);
    if (!confirmed) return;
    const { error } = await supabase
      .from('study_sessions')
      .delete()
      .eq('user_id', user.id)
      .in('id', ids);
    if (error) {
      console.error('Failed to delete sessions:', error);
      return;
    }
    
    
    setSelected(new Set());
    onDeleted?.(ids);
    // refresh list
    setPage(0);
    loadSessions({ pageIndex: 0, reset: true });
  };

  const loadMore = () => {
    const next = page + 1;
    setPage(next);
    loadSessions({ pageIndex: next });
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xl text-white font-semibold">Your Sessions</h2>
      </div>
      <SessionFilters filters={filters} onChange={setFilters} topics={[]} />
      <div className="flex gap-2">
        <CustomTextField
          label="Search notes/topic"
          value={search}
          onChange={(e: any) => setSearch(e.target.value)}
          sx={{ minWidth: 240 }}
        />
        <CustomButton onClick={() => loadSessions({ pageIndex: 0, reset: true })}>Apply</CustomButton>
      </div>

      {selected.size > 0 && (
        <div className="flex items-center justify-between border border-theme rounded-md p-2 bg-black-2">
          <div className="text-white">{selected.size} selected</div>
          <div className="flex gap-2">
            <CustomButton onClick={handleDelete} color="error">Delete</CustomButton>
            <CustomButton onClick={() => setSelected(new Set())} variant="outlined">Clear</CustomButton>
          </div>
        </div>
      )}

      <div className="overflow-x-auto border border-theme rounded-md">
        <table className="min-w-full text-white">
          <thead className="bg-black-2">
            <tr>
              <th className="p-2 text-left border-b border-theme">
                <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAll} />
              </th>
              <th className="p-2 text-left border-b border-theme">Date</th>
              <th className="p-2 text-left border-b border-theme">Duration</th>
              <th className="p-2 text-left border-b border-theme">Topic</th>
              <th className="p-2 text-left border-b border-theme">Pomodoro</th>
              <th className="p-2 text-left border-b border-theme">Notes</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => {
              const isSelected = selected.has(s.id);
              const highlight = selectedId === s.id;
              return (
                <tr
                  key={s.id}
                  className={`border-b border-theme cursor-pointer ${highlight ? 'bg-black-3' : 'hover:bg-black-2'}`}
                  onClick={() => onSelect?.(s.id)}
                >
                  <td className="p-2" onClick={(e) => { e.stopPropagation(); toggleSelection(s.id); }}>
                    <input type="checkbox" checked={isSelected} onChange={() => toggleSelection(s.id)} />
                  </td>
                  <td className="p-2">{new Date(s.start_time).toLocaleString()}</td>
                  <td className="p-2">{formatSeconds(s.total_seconds)}</td>
                  <td className="p-2">{s.topic_name || 'None'}</td>
                  <td className="p-2">{s.pomodoro ? 'Yes' : 'No'}</td>
                  <td className="p-2 max-w-xs truncate">{s.notes || ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {sessions.length >= (page + 1) * pageSize && (
        <CustomButton onClick={loadMore}>Load more</CustomButton>
      )}
    </div>
  );
}

