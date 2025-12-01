"use client";

import React from "react";
import { CustomBox, CustomTypography } from "@/components/ui";

export interface KpiMiniCardProps {
  label: string;
  value: React.ReactNode;
}

const KpiMiniCard: React.FC<KpiMiniCardProps> = ({ label, value }) => (
  <CustomBox
    bordered
    sx={{
      borderColor: "rgba(255,255,255,0.08)",
      backgroundColor: "rgba(255,255,255,0.02)",
      px: 3,
      py: 2.5,
      borderRadius: (theme) => (theme.shape.borderRadius as number) * 2,
    }}
  >
    <CustomTypography
      variant="caption"
      sx={{
        textTransform: "uppercase",
        letterSpacing: 0.5,
        color: "text.secondary",
      }}
    >
      {label}
    </CustomTypography>
    <CustomTypography variant="h6" sx={{ fontWeight: 600, color: "text.primary" }}>
      {value}
    </CustomTypography>
  </CustomBox>
);

export default KpiMiniCard;
