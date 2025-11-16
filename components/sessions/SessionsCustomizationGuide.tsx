"use client";

import PanelGuide from "@/components/customization/PanelGuide";
import { IconClockHour4, IconPhoto, IconTypography } from "@tabler/icons-react";

const SessionsCustomizationGuide = () => (
  <PanelGuide
    title="Dial in your timer"
    intro="Every tweak updates the timer instantly so you can find a flow that matches your rhythm."
    items={[
      {
        icon: IconClockHour4,
        title: "Timer chrome",
        description: "Resize, reposition, and set focus outlines to keep the session front and center.",
      },
      {
        icon: IconPhoto,
        title: "Backdrop layers",
        description: "Swap colors, gradients, or drop in a video loop to set the tone for deep focus.",
      },
      {
        icon: IconTypography,
        title: "Typography",
        description: "Preview fonts and weight changes in place before committing to your new look.",
      },
    ]}
  />
);

export default SessionsCustomizationGuide;
