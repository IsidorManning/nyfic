import { useEffect, useMemo, useState, useRef } from "react";
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useDemoData } from '@/lib/demo/DemoDataContext';

const supabase = createBrowserSupabase();

export type TopicMetrics = {
  totalSeconds: number;
  weekSeconds: number;
  monthSeconds: number;
  sessionCount: number;
  weekSessionCount: number;
  monthSessionCount: number;
  streakDays: number;
  lastSessionAt: string | null;
  goalProgress: number | null;
};

export type TopicMetricsMap = Record<string, TopicMetrics>;

export const useTopicMetrics = (userId: string | null, topicIds: string[]) => {
  const demoData = useDemoData();
  const demoMetrics = demoData?.topicMetrics;
  const [metrics, setMetrics] = useState<TopicMetricsMap>(demoMetrics ?? {});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fetchedKeysRef = useRef(new Set<string>());
  const topicKey = useMemo(() => JSON.stringify(topicIds ?? []), [topicIds]);

  useEffect(() => {
    if (demoMetrics) {
      setMetrics(demoMetrics);
      setLoading(false);
      setError(null);
      return;
    }
    if (!userId) return; // don’t fetch if not logged in
    if (!topicIds || topicIds.length === 0) return;

    let cancelled = false;
    const fetchKey = `${userId}:${topicKey}`;
    const fetchedKeys = fetchedKeysRef.current;
    if (fetchedKeys.has(fetchKey)) return;
    fetchedKeys.add(fetchKey);

    const fetchMetrics = async () => {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase.rpc("get_topic_metrics", {
        p_topic_ids: topicIds,
      });

      if (cancelled) return;

      if (error) {
        console.error("get_topic_metrics error", error);
        setError(error.message);
        setLoading(false);
        return;
      }

      // data is an array of rows; convert to map keyed by topic_id
      const map: TopicMetricsMap = {};
      for (const row of data ?? []) {
        const topicId: string = row.topic_id;
        map[topicId] = {
          totalSeconds: Number(row.total_seconds ?? 0),
          weekSeconds: Number(row.week_seconds ?? 0),
          monthSeconds: Number(row.month_seconds ?? 0),
          sessionCount: Number(row.session_count ?? 0),
          weekSessionCount: Number(row.week_session_count ?? 0),
          monthSessionCount: Number(row.month_session_count ?? 0),
          streakDays: Number(row.streak_days ?? 0),
          lastSessionAt: row.last_session_at ?? null,
          goalProgress:
            row.goal_progress !== null ? Number(row.goal_progress) : null,
        };
      }

      setMetrics(map);
      setLoading(false);
    };

    fetchMetrics();

    return () => {
      cancelled = true;
      fetchedKeys.delete(fetchKey);
    };
  }, [demoMetrics, userId, topicIds, topicKey]);

  return { metrics, loading, error };
};
