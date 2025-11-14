"use client";

import React from "react";
import { buildSparklineGeometry } from "./utils";
import { useTheme } from "@mui/material/styles";

interface MiniSparklineProps {
  values: number[];
  height?: number;
  color?: string;
  strokeWidth?: number;
  highlightIndex?: number | null;
  highlightRadius?: number;
}

const MiniSparkline: React.FC<MiniSparklineProps> = ({
  values,
  height = 40,
  strokeWidth = 1.25,
  highlightIndex = null,
  highlightRadius = 2,
}) => {
  const theme = useTheme();
  const accent = theme.palette.primary.main;
  const width = 160;
  const dataset = values.length ? values : [0];
  const { path, points } = buildSparklineGeometry(dataset, width, height);
  const highlightPoint =
    highlightIndex != null && highlightIndex >= 0 && highlightIndex < points.length
      ? points[highlightIndex]
      : null;

  return (
    <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <path
        d={path || `M0 ${height} L${width} ${height}`}
        stroke={accent}
        strokeWidth={strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {highlightPoint ? <circle cx={highlightPoint.x} cy={highlightPoint.y} r={highlightRadius} fill={accent} /> : null}
    </svg>
  );
};

export default MiniSparkline;
