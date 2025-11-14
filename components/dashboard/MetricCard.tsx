"use client";

import React from "react";
import CustomTooltip from "../CustomTooltip";
import { CustomBox, CustomStack, CustomTypography } from "@/components/ui";

type IconComponent = React.ComponentType<{ className?: string }>;

export interface MetricCardProps {
  icon?: IconComponent;
  title: string;
  value: string | number;
  progress?: number;
  tooltip?: string;
  variant?: "default" | "compact";
}

const MetricCard: React.FC<MetricCardProps> = ({
  icon: Icon,
  title,
  value,
  progress = 0,
  tooltip,
  variant = "default",
}) => {
  const clampedProgress = Math.min(Math.max(progress, 0), 1) * 100;
  const padding = variant === "compact" ? { xs: 2, md: 2.5 } : 3;
  const gap = variant === "compact" ? 1 : 1.5;

  return (
    <CustomBox
      bordered
      sx={{
        p: padding,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        gap,
      }}
    >
      <CustomStack direction="row" spacing={1} alignItems="center">
        {Icon ? <Icon className="h-4 w-4 text-pink" /> : null}
        <CustomTypography variant="caption" color="text.secondary" component="span">
          {title}
        </CustomTypography>
        {tooltip ? <CustomTooltip content={tooltip} icon /> : null}
      </CustomStack>
      <CustomTypography variant={variant === "compact" ? "h6" : "h5"}>
        {value}
      </CustomTypography>
      <div className="w-full rounded-full bg-gray-800" style={{ height: 4 }}>
        <div
          className="h-full rounded-full bg-pink"
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
    </CustomBox>
  );
};

export default MetricCard;
