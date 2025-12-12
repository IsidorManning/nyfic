"use client";

import React, { ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { IconX } from "@tabler/icons-react";
import clsx from "clsx";
import { CustomBackdrop, CustomBox } from "@/components/ui";
import { useOverlayPortalContext } from "@/lib/OverlayPortalContext";

type OverlayPageProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  headerActions?: ReactNode;
  children: React.ReactNode;
  maxWidthClassName?: string;
  className?: string;
  surfaceColor?: string;
};

const OverlayPage: React.FC<OverlayPageProps> = ({
  isOpen,
  onClose,
  title,
  headerActions,
  children,
  maxWidthClassName = "max-w-3xl",
  className,
  surfaceColor = "#101010",
}) => {
  const [mounted, setMounted] = useState(false);
  const overlayPortal = useOverlayPortalContext();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!overlayPortal?.registerOverlay || !isOpen) return undefined;
    overlayPortal.registerOverlay(true);
    return () => {
      overlayPortal.registerOverlay?.(false);
    };
  }, [isOpen, overlayPortal]);

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  const stopPropagation = (event: React.MouseEvent | React.PointerEvent) => {
    event.stopPropagation();
  };

  const overlayContent = (
    <CustomBackdrop open={isOpen} onClick={onClose} sx={{ bgcolor: "rgba(8,8,8,0.8)" }}>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            className={clsx("flex w-full justify-center px-4 py-8", className)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              className={clsx("w-full", maxWidthClassName)}
              onClick={stopPropagation}
            >
              <CustomBox
                bordered
                sx={{
                  borderRadius: 4,
                  overflow: "hidden",
                  bgcolor: surfaceColor,
                }}
              >
                <div className="flex items-center justify-between gap-4 border-b border-white/5 px-5 py-4">
                  <div className="min-w-0">
                    {typeof title === "string" || typeof title === "number" ? (
                      <p className="text-lg font-semibold text-white">{title ?? "Quick action"}</p>
                    ) : (
                      title ?? <p className="text-lg font-semibold text-white">Quick action</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {headerActions}
                    <button
                      type="button"
                      onClick={onClose}
                      className="rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                      aria-label="Close overlay"
                    >
                      <IconX size={20} />
                    </button>
                  </div>
                </div>
                <div className="max-h-[80vh] overflow-y-auto px-5 py-6 sm:px-6 sm:py-7">
                  {children}
                </div>
              </CustomBox>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </CustomBackdrop>
  );

  const target = overlayPortal?.target ?? document.body;
  return createPortal(overlayContent, target);
};

export default OverlayPage;
