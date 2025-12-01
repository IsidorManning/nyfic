"use client";

import { CUSTOMIZATION_TOP_BAR_HEIGHT } from "@/components/customization/CustomizationTopBar";
import { useCustomizationMode } from "@/lib/CustomizationModeContext";

const NavbarSpacer = () => {
  const { isEditing } = useCustomizationMode();

  return (
    <div
      aria-hidden="true"
      className={isEditing ? undefined : "h-0 sm:h-[50px]"}
      style={isEditing ? { height: `${CUSTOMIZATION_TOP_BAR_HEIGHT}px` } : undefined}
    />
  );
};

export default NavbarSpacer;
