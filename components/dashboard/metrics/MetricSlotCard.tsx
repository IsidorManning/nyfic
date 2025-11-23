"use client";

import React from "react";
import clsx from "clsx";
import CustomTooltip from "@/components/CustomTooltip";
import {
  CustomBox,
  CustomSkeleton,
  CustomStack,
  CustomTypography,
} from "@/components/ui";
import {
  METRICS,
  formatMetricValue,
  type DashboardMetricKey,
  type FormattedMetricValue,
} from "./catalog";
import type {
  DashboardMetricSlotId,
  MetricSlotConfig,
  MetricCardAppearance,
  MetricStylePreset,
} from "@/components/customization/dashboard/dashboardConfig";

type MetricSlotCardVariant = "hero" | "summary";

export interface MetricSlotCardProps {
  slot: MetricSlotConfig;
  value: unknown;
  loading?: boolean;
  isEditing: boolean;
  isSelected: boolean;
  onSelect?: (slotId: DashboardMetricSlotId) => void;
  className?: string;
  variant?: MetricSlotCardVariant;
}

const appearanceDefaults: Record<MetricCardAppearance, {
  padding: { xs: number; sm?: number };
  valueVariant: "h5" | "subtitle1" | "h6";
  minWidth: number;
  borderRadius: number;
  borderColor: string;
  showProgress: boolean;
}> = {
  spotlight: {
    padding: { xs: 2.25, sm: 2.75 },
    valueVariant: "h5",
    minWidth: 180,
    borderRadius: 18,
    borderColor: "rgba(255,255,255,0.08)",
    showProgress: false,
  },
  panel: {
    padding: { xs: 1.75 },
    valueVariant: "subtitle1",
    minWidth: 150,
    borderRadius: 16,
    borderColor: "rgba(255,255,255,0.12)",
    showProgress: false,
  },
  stat: {
    padding: { xs: 2 },
    valueVariant: "h6",
    minWidth: 160,
    borderRadius: 16,
    borderColor: "rgba(255,255,255,0.1)",
    showProgress: true,
  },
};

const STYLE_PRESETS: Record<MetricStylePreset, { background: string; borderColor: string; shadow: string }> = {
  obsidian: {
    background: "linear-gradient(135deg, rgba(14,14,18,0.95), rgba(5,5,7,0.85))",
    borderColor: "rgba(255,255,255,0.08)",
    shadow: "0 15px 25px rgba(0,0,0,0.35)",
  },
  graphite: {
    background: "linear-gradient(135deg, rgba(39,39,46,0.9), rgba(22,22,28,0.85))",
    borderColor: "rgba(255,255,255,0.12)",
    shadow: "0 18px 30px rgba(0,0,0,0.25)",
  },
  slate: {
    background: "linear-gradient(135deg, rgba(32,34,40,0.95), rgba(17,18,22,0.9))",
    borderColor: "rgba(255,255,255,0.05)",
    shadow: "0 12px 22px rgba(0,0,0,0.3)",
  },
  void: {
    background: "linear-gradient(135deg, rgba(6,6,7,0.95), rgba(2,2,3,0.85))",
    borderColor: "rgba(255,255,255,0.04)",
    shadow: "0 10px 20px rgba(0,0,0,0.35)",
  },
  ember: {
    background: "linear-gradient(135deg, rgba(50,34,40,0.95), rgba(21,10,15,0.9))",
    borderColor: "rgba(206,171,177,0.4)",
    shadow: "0 18px 28px rgba(206,171,177,0.25)",
  },
};

const MetricSlotCard: React.FC<MetricSlotCardProps> = ({
  slot,
  value,
  loading = false,
  isEditing,
  isSelected,
  onSelect,
  className,
  variant = "hero",
}) => {
  const definition = METRICS[slot.metricKey as DashboardMetricKey];
  if (!definition) return null;

  const formattedValue: FormattedMetricValue = loading
    ? { primary: "…" }
    : formatMetricValue(slot.metricKey as DashboardMetricKey, value);
  const fallbackAppearance: MetricCardAppearance =
    variant === "summary" ? "panel" : variant === "hero" ? "spotlight" : "stat";
  const appearance = slot.appearance ?? fallbackAppearance;
  const appearanceStyle = appearanceDefaults[appearance] ?? appearanceDefaults.spotlight;
  const presetName: MetricStylePreset = slot.stylePreset ?? "obsidian";
  const presetStyles = STYLE_PRESETS[presetName] ?? STYLE_PRESETS.obsidian;
  const showProgressBar = appearanceStyle.showProgress && typeof formattedValue.progress === "number";
  const progressValue = showProgressBar
    ? Math.min(Math.max(formattedValue.progress ?? 0, 0), 1)
    : null;
  const iconEmoji = slot.customEmoji?.trim();
  const IconComponent = slot.useMetricIcon !== false ? METRICS[slot.metricKey as DashboardMetricKey]?.icon : null;
  const selectionShadow = isSelected
    ? "0 0 0 1px rgba(206,171,177,0.8), 0 18px 35px rgba(206,171,177,0.35)"
    : presetStyles.shadow;
  const selectionBackground = isSelected
    ? "linear-gradient(125deg, rgba(206,171,177,0.18), rgba(20,20,24,0.8))"
    : presetStyles.background;
  const borderColor = isSelected ? "rgba(206,171,177,0.8)" : presetStyles.borderColor;

  return (
    <CustomBox
      component="button"
      type="button"
      onClick={
        isEditing
          ? (event: React.MouseEvent) => {
              event.stopPropagation();
              onSelect?.(slot.id);
            }
          : undefined
      }
      disabled={!isEditing}
      bordered
      className={clsx("w-full text-left transition-all duration-200", className, isEditing ? "cursor-pointer" : "cursor-default")}
      sx={{
        px: appearanceStyle.padding,
        py: appearanceStyle.padding,
        opacity: slot.isVisible ? 1 : 0.4,
        borderRadius: appearanceStyle.borderRadius,
        borderColor,
        background: selectionBackground,
        boxShadow: selectionShadow,
        minWidth: appearanceStyle.minWidth,
        flex: variant === "hero" ? "1 1 180px" : "1 1 auto",
      }}
    >
      <CustomStack spacing={1.25}>
        <CustomStack direction="row" spacing={0.75} alignItems="center">
          {iconEmoji ? (
            <span className="text-lg" aria-hidden>
              {iconEmoji}
            </span>
          ) : IconComponent ? (
            <IconComponent className="h-4 w-4 text-[#CEABB1]" />
          ) : null}
          <CustomTypography variant="caption" color="text.secondary">
            {definition.label}
          </CustomTypography>
          {definition.description ? (
            <CustomTooltip content={definition.description} icon iconSize={14} />
          ) : null}
        </CustomStack>
        {loading ? (
          <CustomSkeleton sx={{ width: "70%", height: 28, borderRadius: 1 }} />
        ) : (
          <div>
            <CustomTypography variant={appearanceStyle.valueVariant as any} sx={{ fontWeight: 600 }}>
              {formattedValue.primary}
            </CustomTypography>
            {formattedValue.secondary ? (
              <CustomTypography variant="body2" color="text.secondary">
                {formattedValue.secondary}
              </CustomTypography>
            ) : null}
          </div>
        )}
        {showProgressBar && progressValue !== null ? (
          <div className="w-full rounded-full bg-white/10" style={{ height: 4 }}>
            <div
              className="h-full rounded-full bg-[#CEABB1]"
              style={{ width: `${progressValue * 100}%` }}
            />
          </div>
        ) : null}
      </CustomStack>
    </CustomBox>
  );
};

export default MetricSlotCard;
