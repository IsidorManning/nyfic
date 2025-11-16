"use client";

import type { ComponentType } from "react";
import { Box } from "@mui/material";
import CustomStack from "@/components/ui/CustomStack";
import CustomTypography from "@/components/ui/CustomTypography";
import CustomDivider from "@/components/ui/CustomDivider";

type IconComponent = ComponentType<{ size?: number; stroke?: number; className?: string }>;

export type PanelGuideItem = {
  icon: IconComponent;
  title: string;
  description: string;
};

type PanelGuideProps = {
  title: string;
  intro?: string;
  items: PanelGuideItem[];
};

const PanelGuide = ({ title, intro, items }: PanelGuideProps) => (
  <CustomStack spacing={3} sx={{ color: "text.primary" }}>
    <CustomStack spacing={1}>
      <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
        {title}
      </CustomTypography>
      {intro ? (
        <CustomTypography variant="body2" color="text.secondary">
          {intro}
        </CustomTypography>
      ) : null}
    </CustomStack>

    <CustomDivider />

    <CustomStack spacing={2.5}>
      {items.map(({ icon: Icon, title: itemTitle, description }) => (
        <Box
          key={itemTitle}
          sx={{
            display: "flex",
            gap: 1.5,
            alignItems: "flex-start",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 2,
            px: 2,
            py: 1.5,
            backgroundColor: "rgba(255,255,255,0.02)",
          }}
        >
          <Box
            sx={{
              width: 36,
              height: 36,
              borderRadius: 1,
              backgroundColor: "rgba(255,255,255,0.06)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon size={18} stroke={1.5} className="text-white/80" />
          </Box>
          <Box>
            <CustomTypography variant="subtitle2" sx={{ fontWeight: 600 }}>
              {itemTitle}
            </CustomTypography>
            <CustomTypography variant="body2" color="text.secondary">
              {description}
            </CustomTypography>
          </Box>
        </Box>
      ))}
    </CustomStack>
  </CustomStack>
);

export default PanelGuide;
