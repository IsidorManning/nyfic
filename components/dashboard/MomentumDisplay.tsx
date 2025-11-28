"use client";

import React, { useMemo } from "react";
import UnderlineLink from "@/components/UnderlineLink";
import CustomTooltip from "@/components/CustomTooltip";
import { CustomBox, CustomStack, CustomTypography } from "@/components/ui";
import { Link } from "@mui/material";

type DurationSeconds = number;

export interface MomentumFeatureVisibility {
  currentSessionLink?: boolean;
}

export interface MomentumDisplayProps {
  totalSeconds: DurationSeconds;
  currentSessionTime: DurationSeconds;
  isRunning: boolean;
  formatTime: (seconds: DurationSeconds) => string;
  isBreak: boolean;
  featureVisibility?: MomentumFeatureVisibility | null;
}

const DEFAULT_FEATURE_VISIBILITY: Required<MomentumFeatureVisibility> = {
  currentSessionLink: true,
};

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
    const minuteValue = hours > 0 ? minutes.toString().padStart(2, "0") : minutes.toString();
    parts.push(`${minuteValue}m`);
  }
  const shouldPadSeconds = hours > 0 || minutes > 0;
  const secondsValue = shouldPadSeconds ? secs.toString().padStart(2, "0") : secs.toString();
  parts.push(`${secondsValue}s`);
  return parts.join(" ");
};

const MomentumDisplay: React.FC<MomentumDisplayProps> = ({
  totalSeconds,
  currentSessionTime,
  isRunning,
  formatTime,
  isBreak,
  featureVisibility = null,
}) => {
  const resolvedFeatures = useMemo(
    () => ({
      ...DEFAULT_FEATURE_VISIBILITY,
      ...(featureVisibility ?? {}),
    }),
    [featureVisibility],
  );

  return (
    <CustomBox
      sx={{
        p: { xs: 2.5, md: 3 },
        display: "flex",
        flexDirection: "column",
        gap: 2,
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
              {formatDurationDetailed(totalSeconds)}
            </CustomTypography>
            <CustomTypography variant="h5" color="text.primary">
              of being curious
            </CustomTypography>
          </CustomStack>
        </CustomStack>
        {isRunning && resolvedFeatures.currentSessionLink ? (
          <Link
            href="/sessions"
            className="text-sm font-medium text-white transition-colors duration-200 hover:text-pink"
          >
            {isBreak ? "Break" : "Current session"}:{" "}
            <span className="font-semibold text-pink">{formatTime(currentSessionTime)}</span>
          </Link>
        ) : null}
      </CustomStack>
    </CustomBox>
  );
};

export default MomentumDisplay;
