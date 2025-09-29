"use client";
import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useAuth } from "@/lib/AuthContext";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { useSearchParams, useRouter } from "next/navigation";
import HistoryFilters, { type HistoryFiltersValue, type DateRangeKey } from "@/components/history/HistoryFilters";
import SessionHistoryTable, { type SessionRow } from "@/components/history/SessionHistoryTable";
import Notification from "@/components/Notification";
import UpgradeNotice from "@/components/UpgradeNotice";
import { getUserPlan } from "@/lib/utils/subscriptionUtils";
import { useTopics } from "@/lib/hooks/useTopics";

const supabase = createBrowserSupabase();
const PAGE_SIZE = 25;

const RANGE_LABELS: Record<DateRangeKey, string> = {
  week: "Last week",
  month: "Last month",
  six: "Last 6 months",
  all: "All time",
};

function parseQuery(sp: URLSearchParams) {
  const range = (sp.get('range') as DateRangeKey) || 'month';
  const topicId = sp.get('topic') || null;
  const q = sp.get('q') || '';
  const onlyPomodoro = sp.get('pomodoro') === '1';
  const onlyInterrupted = sp.get('interrupted') === '1';
  const page = Math.max(0, parseInt(sp.get('page') || '0', 10));
  const sortKey = (sp.get('sort') || 'date') as 'date' | 'duration' | 'topic' | 'break';
  const dir = (sp.get('dir') || 'desc') as 'asc' | 'desc';
  return { filters: { range, topicId, q, onlyPomodoro, onlyInterrupted } as HistoryFiltersValue, page, sort: { key: sortKey, dir } };
}

function rangeToBounds(key: DateRangeKey): [Date | null, Date | null] {
  const now = new Date();
  const end = now;
  const start = new Date(now);
  if (key === 'week') start.setDate(now.getDate() - 7);
  else if (key === 'month') start.setMonth(now.getMonth() - 1);
  else if (key === 'six') start.setMonth(now.getMonth() - 6);
  else return [null, null];
  return [start, end];
}

function HistoryPage() {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const searchParams = useSearchParams();
  const router = useRouter();

  const { filters: initialFilters, page: initialPage, sort: initialSort } = useMemo(() => parseQuery(new URLSearchParams(Array.from(searchParams.entries()))), [searchParams]);
  const [filters, setFilters] = useState<HistoryFiltersValue>(initialFilters);
  const [page, setPage] = useState<number>(initialPage);
  const [sort, setSort] = useState<{ key: 'date' | 'duration' | 'topic' | 'break'; dir: 'asc' | 'desc' }>(initialSort);
  const [rows, setRows] = useState<SessionRow[]>([]);
  const [hasNext, setHasNext] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [totalCount, setTotalCount] = useState<number>(0);

  const [plan, setPlan] = useState<"free" | "pro" | string>("free");
  const [planLoading, setPlanLoading] = useState<boolean>(true);
  const isPro = plan === "pro";
  const [upgradeMessage, setUpgradeMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const fetchPlan = async () => {
      if (!user) {
        if (!cancelled) {
          setPlan("free");
          setPlanLoading(false);
        }
        return;
      }
      setPlanLoading(true);
      try {
        const currentPlan = await getUserPlan(user.id);
        if (!cancelled) {
          setPlan(currentPlan);
        }
      } catch (err) {
        console.error("Failed to load plan", err);
        if (!cancelled) {
          setPlan("free");
        }
      } finally {
        if (!cancelled) {
          setPlanLoading(false);
        }
      }
    };

    fetchPlan();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!upgradeMessage) return;
    const timeout = setTimeout(() => setUpgradeMessage(null), 4000);
    return () => clearTimeout(timeout);
  }, [upgradeMessage]);

  useEffect(() => {
    if (planLoading || isPro) return;
    let changed = false;
    setFilters((prev) => {
      if (prev.range === 'week') return prev;
      changed = true;
      return { ...prev, range: 'week' };
    });
    if (changed) {
      setPage(0);
    }
  }, [planLoading, isPro]);

  // keep URL in sync
  useEffect(() => {
    const sp = new URLSearchParams();
    sp.set('range', filters.range);
    if (filters.topicId) sp.set('topic', filters.topicId); else sp.delete('topic');
    if (filters.q) sp.set('q', filters.q); else sp.delete('q');
    if (filters.onlyPomodoro) sp.set('pomodoro', '1'); else sp.delete('pomodoro');
    if (filters.onlyInterrupted) sp.set('interrupted', '1'); else sp.delete('interrupted');
    sp.set('sort', sort.key);
    sp.set('dir', sort.dir);
    sp.set('page', String(page));
    router.replace(`/history?${sp.toString()}`);
  }, [filters, page, sort, router]);

  const fetchRows = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { range, topicId, q, onlyPomodoro, onlyInterrupted } = filters;
    const { key, dir } = sort;
    const activeRange = !planLoading && !isPro ? 'week' : range;
    const query = supabase
      .from('study_sessions')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id);

    // date range
    const [start, end] = rangeToBounds(activeRange);
    if (start) query.gte('start_time', start.toISOString());
    if (end) query.lte('start_time', end.toISOString());

    // filters
    if (topicId) query.eq('topic_id', topicId);
    if (onlyPomodoro) query.eq('pomodoro', true);
    if (onlyInterrupted) query.eq('interrupted', true);
    if (q) query.or(`notes.ilike.%${q}%,topic_name.ilike.%${q}%`);

    // sorting
    if (key === 'date') query.order('start_time', { ascending: dir === 'asc' });
    else if (key === 'duration') query.order('total_seconds', { ascending: dir === 'asc' });
    else if (key === 'topic') query.order('topic_name', { ascending: dir === 'asc' });
    else if (key === 'break') {
      query.order('break_time', { ascending: dir === 'asc' });
      query.order('paused_seconds', { ascending: dir === 'asc' });
    }

    // pagination
    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1; // inclusive
    query.range(from, to);

    const { data, error, count } = await query;
    if (error) {
      console.error('Failed to fetch history', error);
      setRows([]);
      setHasNext(false);
      setTotalCount(0);
      setLoading(false);
      return;
    }

    const items = (data || []) as any[];
    setTotalCount(typeof count === 'number' ? count : items.length);
    setHasNext((from + items.length) < (count || 0));
    const mapped: SessionRow[] = items.map((r) => {
      const startedAt = r.start_time || r.started_at || r.created_at;
      const endedAt = r.end_time || null;
      const durationSec = Number.isFinite(r.total_seconds) ? r.total_seconds : Math.max(0, Math.floor((new Date(endedAt || startedAt).getTime() - new Date(startedAt).getTime()) / 1000));
      const breakTime = Math.max(0, Number(r.break_time) || 0);
      const pausedSec = Math.max(0, Number(r.paused_seconds) || 0);
      const combinedBreak = Boolean(r.pomodoro) ? breakTime + pausedSec : pausedSec;

      return {
        id: String(r.id),
        startedAt,
        endedAt,
        durationSec,
        topic: r.topic_name || null,
        breakSec: combinedBreak,
        pausedSec,
        isPomodoro: Boolean(r.pomodoro),
        notes: r.notes || null,
      };
    });
    setRows(mapped);
    setLoading(false);
  }, [filters, sort, page, user, planLoading, isPro]);

  useEffect(() => { fetchRows(); }, [fetchRows]);

  const handleLockedRangeSelect = useCallback((range: DateRangeKey) => {
    const label = RANGE_LABELS[range] ?? 'Longer history';
    setUpgradeMessage(`Upgrade to Nyfic Pro to explore ${label.toLowerCase()} of session history.`);
  }, []);

  const handleEdit = useCallback((id: string) => {
    if (!isPro) {
      setUpgradeMessage('Editing individual sessions is a Nyfic Pro feature. Upgrade to make detailed changes.');
      return;
    }
    router.push(`/sessions/editing?select=${id}`);
  }, [isPro, router]);

  const onDelete = async (id: string) => {
    if (!user) return;
    const { error } = await supabase
      .from('study_sessions')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) {
      console.error('Failed to delete', error);
    }
    fetchRows();
  };

  const topicOptions = useMemo(() => (topics || []).map((t: any) => ({ id: String(t.topic_id || t.id), name: t.name })), [topics]);

  const lockedRanges: DateRangeKey[] = !planLoading && !isPro ? ['month', 'six', 'all'] : [];

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-black pt-24">
        <div className="max-w-5xl mx-auto px-4 md:px-6 space-y-4">
          <div className="flex items-end justify-between">
            <h1 className="text-3xl font-bold text-white">Session History</h1>
            <div className="text-sm text-neutral-400">{totalCount} results</div>
          </div>
          {upgradeMessage && (
            <Notification
              text={upgradeMessage}
              upgradeButton
              className="border border-pink/50 bg-black-2"
            />
          )}
          {!planLoading && !isPro && (
            <div className="text-sm text-neutral-200">
              <UpgradeNotice
                mode="inline"
                plan={plan}
                message="Upgrade to Nyfic Pro to browse more than seven days of session history and unlock the session editor."
                buttonText="Upgrade"
              />
            </div>
          )}
          <HistoryFilters
            topics={topicOptions}
            value={filters}
            onChange={(v) => { setPage(0); setFilters(v); }}
            lockedRanges={lockedRanges}
            onLockedRangeSelect={handleLockedRangeSelect}
          />
          {loading ? (
            <div className="rounded-2xl border border-[#2a2a2a] bg-neutral-900/40 p-6 text-white">Loading…</div>
          ) : (
            <SessionHistoryTable
              rows={rows}
              sort={sort}
              onSortChange={(s) => { setPage(0); setSort(s); }}
              onEdit={handleEdit}
              onDelete={onDelete}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={(p) => setPage(Math.max(0, p))}
              hasNextPage={hasNext}
              totalCount={totalCount}
            />
          )}
        </div>
      </div>
    </ProtectedRoute>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-black pt-24 text-white">Loading…</div>}>
      <HistoryPage />
    </Suspense>
  );
}

