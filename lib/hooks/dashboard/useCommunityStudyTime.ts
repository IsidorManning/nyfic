"use client";

import { useEffect, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { useDemoData } from "@/lib/demo/DemoDataContext";

type CommunityTimeRow = {
  total_study_time: number | null;
};

const supabase = createBrowserSupabase();

export const useCommunityStudyTime = () => {
  const [communitySeconds, setCommunitySeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const demoData = useDemoData();

  useEffect(() => {
    if (typeof demoData?.dashboardCommunitySeconds === "number") {
      setCommunitySeconds(demoData.dashboardCommunitySeconds);
      setLoading(false);
      return;
    }
    let isMounted = true;
    const fetchCommunityTime = async () => {
      try {
        setLoading(true);
        const { data, error } = await supabase.rpc("get_authenticated_community_time");
        if (error) throw error;
        if (!isMounted) return;
        const rows = (data as CommunityTimeRow[] | undefined) ?? [];
        setCommunitySeconds(rows[0]?.total_study_time ?? 0);
      } catch (error) {
        if (process.env.NODE_ENV !== "production") {
          console.error("Failed to fetch community study time", error);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    void fetchCommunityTime();

    return () => {
      isMounted = false;
    };
  }, [demoData]);

  return {
    communitySeconds,
    loading,
  };
};

export default useCommunityStudyTime;
