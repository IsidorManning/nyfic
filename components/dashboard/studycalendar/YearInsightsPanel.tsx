"use client";

import React from "react";
import { CustomBox, CustomStack, CustomTypography } from "@/components/ui";
import { HighlightItem } from "./types";
import { formatHoursCompact } from "./utils";

interface YearInsightsPanelProps {
  summaryLine: string;
  stats: Array<{ id: string; label: string; value: React.ReactNode }>;
  topTopics: Array<{ name: string; seconds: number }>;
  highlights: HighlightItem[];
}

const YearInsightsPanel: React.FC<YearInsightsPanelProps> = ({
  summaryLine,
  stats,
  topTopics,
  highlights,
}) => (
  <CustomBox bordered sx={{ p: { xs: 2, md: 3 }, height: "100%" }}>
    <CustomStack spacing={2.5}>
      <div>
        <CustomTypography
          variant="subtitle2"
          color="text.secondary"
          sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
        >
          Year insights
        </CustomTypography>
        <CustomTypography variant="body2" color="text.secondary">
          {summaryLine}
        </CustomTypography>
      </div>
      <CustomBox
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            sm: "repeat(3, minmax(0, 1fr))",
          },
          gap: 1.5,
        }}
      >
        {stats.map((stat) => (
          <CustomBox key={stat.id} sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
            <CustomTypography variant="caption" color="text.secondary" sx={{ letterSpacing: 0.5 }}>
              {stat.label}
            </CustomTypography>
            <CustomTypography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {stat.value}
            </CustomTypography>
          </CustomBox>
        ))}
      </CustomBox>
      {topTopics.length ? (
        <div>
          <CustomTypography
            variant="subtitle2"
            color="text.secondary"
            sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
          >
            Top topics
          </CustomTypography>
          <CustomStack direction="row" spacing={1} flexWrap="wrap" sx={{ mt: 1 }}>
            {topTopics.map((topic) => (
              <CustomBox
                key={topic.name}
                sx={{
                  px: 1.5,
                  py: 0.5,
                  borderRadius: 999,
                  backgroundColor: "rgba(255,255,255,0.06)",
                  fontSize: "0.75rem",
                }}
              >
                {topic.name} • {formatHoursCompact(topic.seconds)}
              </CustomBox>
            ))}
          </CustomStack>
        </div>
      ) : null}
      {highlights.length ? (
        <div>
          <CustomTypography
            variant="subtitle2"
            color="text.secondary"
            sx={{ textTransform: "uppercase", fontSize: "0.75rem", letterSpacing: 1 }}
          >
            Highlights
          </CustomTypography>
          <CustomStack spacing={0.75} sx={{ mt: 1 }}>
            {highlights.map((highlight) => (
              <CustomTypography key={highlight.label} variant="body2" color="text.secondary">
                <span style={{ color: "white" }}>{highlight.label}:</span> {highlight.value}
              </CustomTypography>
            ))}
          </CustomStack>
        </div>
      ) : null}
    </CustomStack>
  </CustomBox>
);

export default YearInsightsPanel;
