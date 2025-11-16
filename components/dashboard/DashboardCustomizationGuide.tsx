"use client";

import PanelGuide from "@/components/customization/PanelGuide";
import { IconLayoutGrid, IconDragDrop, IconGauge } from "@tabler/icons-react";

const DashboardCustomizationGuide = () => (
  <PanelGuide
    title="Shape your workspace"
    intro="Drag metrics, stack cards, and craft layouts that reflect how you think. This is the canvas for your curiosity."
    items={[
      {
        icon: IconLayoutGrid,
        title: "Zones & templates",
        description: "Start from a clean preset and rearrange sections without leaving the dashboard.",
      },
      {
        icon: IconDragDrop,
        title: "Direct manipulation",
        description: "Grab any card to move, resize, or duplicate. Handles only show when customization mode is active.",
      },
      {
        icon: IconGauge,
        title: "Adaptive metrics",
        description: "Swap KPI blocks or change visual density without touching a settings modal.",
      },
    ]}
  />
);

export default DashboardCustomizationGuide;
