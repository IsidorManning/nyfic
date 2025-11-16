"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCustomizationMode } from "@/lib/CustomizationModeContext";

const CustomizationCanvasOverlay = () => {
  const { isEditing } = useCustomizationMode();

  return (
    <AnimatePresence>
      {isEditing ? (
        <motion.div
          key="customization-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.08 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            background: "radial-gradient(circle at top, rgba(0,0,0,0.08), rgba(0,0,0,0.15))",
          }}
        />
      ) : null}
    </AnimatePresence>
  );
};

export default CustomizationCanvasOverlay;
