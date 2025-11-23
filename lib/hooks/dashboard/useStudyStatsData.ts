"use client";

import { useEffect, useState } from "react";
import {
  fetchDashboardInsights,
  type DashboardInsights,
  type StudyStatsResult,
} from "@/lib/utils/fetching/dashboardInsights";

export const useStudyStatsData = (userId: string | null | undefined, currentDate: Date) => {
  const [stats, setStats] = useState<StudyStatsResult | null>(null);
  const [insights, setInsights] = useState<DashboardInsights | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setStats(null);
      setInsights(null);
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
  }, [userId, currentDate]);

  return {
    stats,
    insights,
    loading,
  };
};

export default useStudyStatsData;
