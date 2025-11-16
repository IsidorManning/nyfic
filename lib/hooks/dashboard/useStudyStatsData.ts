"use client";

import { useEffect, useState } from "react";
import { fetchStudyStats, type StudyStatsResult } from "@/lib/utils/fetching/analyticsFetchers";

export const useStudyStatsData = (userId: string | null | undefined, currentDate: Date) => {
  const [stats, setStats] = useState<StudyStatsResult | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) {
      setStats(null);
      return;
    }
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        const result = await fetchStudyStats(userId, currentDate);
        if (!isMounted) return;
        setStats(result);
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Failed to fetch study stats", error);
        }
        if (isMounted) {
          setStats(null);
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
    loading,
  };
};

export default useStudyStatsData;
