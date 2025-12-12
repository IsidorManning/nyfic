"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  fetchDashboardInsights,
  type DashboardInsights,
  type StudyStatsResult,
} from "@/lib/utils/fetching/dashboardInsights";

export const useStudyStatsData = (
  userId: string | null | undefined,
  currentDate: Date,
  initialInsights: DashboardInsights | null = null,
) => {
  const [stats, setStats] = useState<StudyStatsResult | null>(
    initialInsights?.studyStats ?? null,
  );
  const [insights, setInsights] = useState<DashboardInsights | null>(initialInsights);
  const [loading, setLoading] = useState(false);
  const initialKeyRef = useRef<string | null>(
    initialInsights ? currentDate.toISOString() : null,
  );
  const currentDateKey = useMemo(() => currentDate.toISOString(), [currentDate]);

  useEffect(() => {
    if (!userId) {
      setStats(initialInsights?.studyStats ?? null);
      setInsights(initialInsights ?? null);
      return;
    }
    if (initialInsights && initialKeyRef.current === currentDateKey) {
      initialKeyRef.current = null;
      return;
    }

    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const result = await fetchDashboardInsights(userId, currentDate);
        if (!isMounted) return;
        setInsights(result);
        setStats(result?.studyStats ?? null);
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Failed to fetch study stats", error);
        }
        if (isMounted) {
          setStats(null);
          setInsights(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    void load();
    return () => {
      isMounted = false;
    };
  }, [userId, currentDate, currentDateKey, initialInsights]);

  return {
    stats,
    insights,
    loading,
  };
};

export default useStudyStatsData;
