"use client";

import React, { useEffect, useMemo, useState } from "react";
import UnderlineLink from "@/components/UnderlineLink";
import CustomTooltip from "@/components/CustomTooltip";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import {
  CustomBox,
  CustomSkeleton,
  CustomStack,
  CustomTypography,
} from "@/components/ui";

type DurationSeconds = number;

export interface MomentumFeatureVisibility {
  currentSessionLink?: boolean;
}

export interface MomentumDisplayProps {
  totalSeconds: DurationSeconds;
  todaySeconds?: DurationSeconds;
  currentSessionTime: DurationSeconds;
  isRunning: boolean;
  formatTime: (seconds: DurationSeconds) => string;
  isBreak: boolean;
  totalSessions: number;
  currentStreak?: number;
  initialCommunityTotal?: DurationSeconds;
  disableCommunityFetch?: boolean;
  featureVisibility?: MomentumFeatureVisibility | null;
}

interface StatItemProps {
  label: string;
  value: string;
  tooltip?: string;
  loading?: boolean;
}

interface CommunityTimeRow {
  total_study_time: number | null;
}

const DEFAULT_FEATURE_VISIBILITY: Required<MomentumFeatureVisibility> = {
  currentSessionLink: true,
};

const supabase = createBrowserSupabase();

const formatDurationDetailed = (seconds: number): string => {
  const safeSeconds = Math.max(0, Number.isFinite(seconds) ? Math.floor(seconds) : 0);

  if (safeSeconds === 0) return "0s";

  const hours = Math.floor(safeSeconds / 3_600);
  const minutes = Math.floor((safeSeconds % 3_600) / 60);
  const secs = safeSeconds % 60;

  const parts: string[] = [];

  if (hours > 0) {
    parts.push(`${hours.toLocaleString()}h`);
  }

  if (hours > 0 || minutes > 0) {
    const minuteValue =
      hours > 0 ? minutes.toString().padStart(2, "0") : minutes.toString();
    parts.push(`${minuteValue}m`);
  }

  const shouldPadSeconds = hours > 0 || minutes > 0;
  const secondsValue = shouldPadSeconds
    ? secs.toString().padStart(2, "0")
    : secs.toString();
  parts.push(`${secondsValue}s`);

  return parts.join(" ");
};

const formatCommunityHours = (seconds: number): string => {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const hours = safeSeconds / 3_600;

  if (hours < 1) {
    const minutes = Math.floor((safeSeconds % 3_600) / 60);
    if (minutes > 0) return `${minutes}m`;
    return safeSeconds > 0 ? `${safeSeconds}s` : "0m";
  }

  return `${Math.floor(hours).toLocaleString()}h`;
};

const StatItem: React.FC<StatItemProps> = ({ label, value, tooltip, loading = false }) => (
  <CustomBox
    bordered
    sx={{
      px: 3,
      py: 1.75,
      minWidth: 160,
      display: "flex",
      flexDirection: "column",
      gap: 0.75,
      bgcolor: "rgba(255,255,255,0.03)",
    }}
  >
    <CustomStack direction="row" spacing={1} alignItems="center">
      <CustomTypography variant="caption" color="text.secondary">
        {label}
      </CustomTypography>
      {tooltip ? <CustomTooltip content={tooltip} icon iconSize={16} /> : null}
    </CustomStack>
    {loading ? (
      <CustomSkeleton sx={{ width: "60%", height: 28, borderRadius: 1 }} />
    ) : (
      <CustomTypography variant="h5" color="text.primary">
        {value}
      </CustomTypography>
    )}
  </CustomBox>
);

const MomentumDisplay: React.FC<MomentumDisplayProps> = ({
  totalSeconds,
  todaySeconds = 0,
  currentSessionTime,
  isRunning,
  formatTime,
  isBreak,
  totalSessions,
  currentStreak = 0,
  initialCommunityTotal = 0,
  disableCommunityFetch = false,
  featureVisibility = null,
}) => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [communityTotal, setCommunityTotal] = useState(initialCommunityTotal);
  const [communityLoading, setCommunityLoading] = useState(
    !disableCommunityFetch && initialCommunityTotal === 0,
  );

  const resolvedFeatures = useMemo(
    () => ({
      ...DEFAULT_FEATURE_VISIBILITY,
      ...(featureVisibility ?? {}),
    }),
    [featureVisibility],
  );

  useEffect(() => {
    setCommunityTotal(initialCommunityTotal);
  }, [initialCommunityTotal]);

  useEffect(() => {
    if (!isRunning || isBreak) {
      setElapsedTime(0);
      return;
    }

    const interval = window.setInterval(() => {
      setElapsedTime((prev) => prev + 1);
    }, 1_000);

    return () => window.clearInterval(interval);
  }, [isRunning, isBreak]);

  useEffect(() => {
    if (disableCommunityFetch) {
      setCommunityLoading(false);
      return;
    }

    let active = true;
    const fetchCommunityTime = async () => {
      try {
        setCommunityLoading(true);
        const { data, error } =
          await supabase.rpc<CommunityTimeRow[]>("get_authenticated_community_time");
        if (error) throw error;
        if (!active) return;
        setCommunityTotal(data?.[0]?.total_study_time ?? 0);
      } catch (error) {
        console.error("Error fetching community study time:", error);
      } finally {
        if (active) {
          setCommunityLoading(false);
        }
      }
    };

    void fetchCommunityTime();

    return () => {
      active = false;
    };
  }, [disableCommunityFetch]);

  const totalTimeWithElapsed = totalSeconds;
  const todayTimeWithElapsed = todaySeconds;
  const communityTimeWithElapsed = communityTotal + elapsedTime;

  return (
    <CustomBox
      bordered
      sx={{
        p: { xs: 2.5, md: 3 },
        display: "flex",
        flexDirection: "column",
        gap: 2.5,
      }}
    >
      <CustomStack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
      >
        <CustomStack spacing={0.75}>
          <CustomStack direction="row" spacing={1} alignItems="center">
            <CustomTypography variant="caption" color="text.secondary">
              Total Study Time
            </CustomTypography>
            <CustomTooltip
              content="Total time you've studied across all sessions, including the current one if it's running."
              icon
              iconSize={14}
            />
          </CustomStack>
          <CustomStack
            direction={{ xs: "column", sm: "row" }}
            spacing={1}
            alignItems={{ xs: "flex-start", sm: "baseline" }}
            flexWrap="wrap"
          >
            <CustomTypography variant="h3" sx={{ fontWeight: 700 }} color="primary.main">
              {formatDurationDetailed(totalTimeWithElapsed)}
            </CustomTypography>
            <CustomTypography variant="h5" color="text.primary">
              of being curious
            </CustomTypography>
          </CustomStack>
        </CustomStack>
        {isRunning && resolvedFeatures.currentSessionLink ? (
          <UnderlineLink
            href="/sessions"
            className="text-sm font-medium text-white transition-colors duration-200 hover:text-pink"
          >
            {isBreak ? "Break" : "Current session"}:{" "}
            <span className="font-semibold text-pink">
              {formatTime(currentSessionTime)}
            </span>
          </UnderlineLink>
        ) : null}


        <CustomStack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          alignItems={{ xs: "stretch", md: "center" }}
          sx={{ flexWrap: "wrap" }}
        >
          <StatItem
            label="🔥 Streak"
            value={`${Math.max(0, currentStreak)} day${currentStreak === 1 ? "" : "s"}`}
            tooltip="Number of consecutive days with at least one study session."
          />
          <StatItem
            label="Today"
            value={formatDurationDetailed(todayTimeWithElapsed)}
            tooltip="Time you've studied today, including the current session if it's running."
          />
          <StatItem
            label="Sessions"
            value={totalSessions.toLocaleString()}
            tooltip="Number of study sessions you've recorded so far."
          />
          <StatItem
            label="Community"
            value={formatCommunityHours(communityTimeWithElapsed)}
            tooltip="Combined study time from everyone currently using Nyfic."
            loading={communityLoading}
          />
        </CustomStack>
      </CustomStack>

    </CustomBox>
  );
};

export default MomentumDisplay;
