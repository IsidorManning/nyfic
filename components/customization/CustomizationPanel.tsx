"use client";

import type { ReactNode } from "react";
import SlideInSidebar from "@/components/SlideInSidebar";
import { useCustomizationState } from "@/lib/CustomizationModeContext";
import CustomTypography from "@/components/ui/CustomTypography";
import CustomStack from "@/components/ui/CustomStack";
import { CUSTOMIZATION_TOP_BAR_HEIGHT } from "@/components/customization/CustomizationTopBar";

type CustomizationPanelProps = {
  surfaceId: string;
  title?: string;
  children?: ReactNode;
};

const CustomizationPanel = ({ surfaceId, title, children }: CustomizationPanelProps) => {
  const { isEditing, activeSurfaceId, exitEditMode } = useCustomizationState();
  const isOpen = isEditing && activeSurfaceId === surfaceId;

  return (
    <SlideInSidebar
      isOpen={isOpen}
      onClose={exitEditMode}
      title={title ?? "Live controls"}
      position="right"
      width="w-full max-w-md"
      backdrop={false}
      docked
      collapsedWidth={0}
      resizable
      defaultWidthPx={420}
      minWidthPx={320}
      maxWidthPx={640}
      className="border-neutral-900 bg-[#070708]"
      offsetTop={CUSTOMIZATION_TOP_BAR_HEIGHT + 12}
      keepMounted
      showHeader={Boolean(title)}
      contentClassName="mt-4"
      onWidthChange={() => { }}
      onResizingChange={() => { }}
    >
      {children ?? (
        <CustomStack spacing={2} sx={{ color: "text.secondary" }}>
          <CustomTypography variant="subtitle1">No selection yet</CustomTypography>
          <CustomTypography variant="body2" color="text.secondary">
            Choose an element on the page to start editing its properties.
          </CustomTypography>
        </CustomStack>
      )}
    </SlideInSidebar>
  );
};

export default CustomizationPanel;
