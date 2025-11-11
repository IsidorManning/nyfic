"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { IconX } from "@tabler/icons-react";
import clsx from "clsx";

type OverlayPageProps = {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  maxWidthClassName?: string;
  className?: string;
};

const OverlayPage: React.FC<OverlayPageProps> = ({
  isOpen,
  onClose,
  title,
  children,
  maxWidthClassName = "max-w-3xl",
  className,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  const handleContainerClick = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const overlayContent = (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-[130] bg-black/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.85 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.div
            className={clsx(
              "fixed inset-0 z-[140] flex items-center justify-center px-4 py-8",
              className,
            )}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onPointerDown={handleContainerClick}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              className={clsx(
                "w-full rounded-3xl border border-white/10 bg-[#101010] text-white shadow-2xl",
                maxWidthClassName,
              )}
            >
              <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
                <p className="text-lg font-semibold">
                  {title ?? "Quick action"}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-full p-2 text-white/70 transition hover:bg-white/10 hover:text-white"
                  aria-label="Close overlay"
                >
                  <IconX size={20} />
                </button>
              </div>
              <div className="max-h-[80vh] overflow-y-auto px-5 py-6 sm:px-6 sm:py-7">
                {children}
              </div>
            </motion.div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  return createPortal(overlayContent, document.body);
};

export default OverlayPage;
