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
} from "./catalog";
import type {
  DashboardMetricSlotId,
  MetricSlotConfig,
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

  const formattedValue = loading ? "…" : formatMetricValue(slot.metricKey, value);
  const variantStyles =
    variant === "hero"
      ? {
          padding: { xs: 2.25, sm: 2.75 },
          borderColor: "rgba(255,255,255,0.08)",
          backgroundColor:
            slot.emphasis === "strong"
              ? "rgba(255,255,255,0.08)"
              : slot.emphasis === "soft"
                ? "rgba(255,255,255,0.03)"
                : "rgba(255,255,255,0.05)",
          valueVariant: "h5",
          minWidth: 180,
        }
      : {
          padding: 1.75,
          borderColor: "rgba(255,255,255,0.12)",
          backgroundColor: "rgba(255,255,255,0.04)",
          valueVariant: "subtitle1",
          minWidth: "auto",
        };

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
      className={clsx(
        "w-full rounded-2xl border transition-all duration-200 text-left",
        isSelected
          ? "border-[#CEABB1] bg-[#CEABB1]/15 shadow-[0_0_0_1px_rgba(206,171,177,0.45)]"
          : "shadow-none",
        isEditing
          ? "cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CEABB1]"
          : "cursor-default",
        className,
      )}
      sx={{
        px: variantStyles.padding,
        py: variantStyles.padding,
        opacity: slot.isVisible ? 1 : 0.4,
        borderColor: variantStyles.borderColor,
        backgroundColor: variantStyles.backgroundColor,
        boxShadow: "none",
        minWidth: variantStyles.minWidth,
        flex: variant === "hero" ? "1 1 180px" : "1 1 auto",
      }}
    >
      <CustomStack spacing={1}>
        <CustomStack direction="row" spacing={0.75} alignItems="center">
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
          <CustomTypography variant={variantStyles.valueVariant as any} sx={{ fontWeight: 600 }}>
            {formattedValue}
          </CustomTypography>
        )}
      </CustomStack>
    </CustomBox>
  );
};

export default MetricSlotCard;
