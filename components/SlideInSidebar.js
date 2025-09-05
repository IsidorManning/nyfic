"use client";

import { useEffect, useRef } from "react";
import { IconX } from "@tabler/icons-react";
import { motion } from "framer-motion";
import { Button, Typography } from "@mui/material";
// optional: swap to a tiny helper if you don’t want this dep
import clsx from "clsx";

const SlideInSidebar = ({
  isOpen,
  onClose,
  title,
  children,
  width = "w-full md:w-[480px]",
  position = "right",           // "right" | "left"
  keepMounted = true,           // keep subtree mounted to preserve form state
  backdrop = true,              // keep backdrop mounted too
}) => {
  const sidebarRef = useRef(null);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    if (isOpen) document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose]);

  // Prevent body scroll when open
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev || "";
    };
  }, [isOpen]);

  // If you explicitly want old behavior
  if (!keepMounted && !isOpen) return null;

  const from = position === "right" ? "100%" : "-100%";

  return (
    <>
      {/* Backdrop (mounted always if keepMounted=true) */}
      {backdrop && (
        <motion.div
          aria-hidden
          onClick={onClose}
          initial={false}
          animate={{ opacity: isOpen ? 0.5 : 0 }}
          transition={{ duration: 0.18 }}
          className={clsx(
            "fixed inset-0 z-[100] bg-black",
            isOpen ? "pointer-events-auto" : "pointer-events-none"
          )}
        />
      )}

      {/* Sidebar (stays mounted → form state survives) */}
      <motion.div
        ref={sidebarRef}
        role="dialog"
        aria-modal="true"
        aria-hidden={!isOpen}
        initial={false}
        animate={{ x: isOpen ? 0 : from }}
        transition={{ type: "spring", damping: 24, stiffness: 220 }}
        className={clsx(
          "fixed top-0 h-full z-[105] bg-black border-theme p-4 md:p-6 overflow-y-auto",
          width,
          position === "right" ? "right-0 border-l" : "left-0 border-r",
          isOpen ? "pointer-events-auto" : "pointer-events-none"
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center mb-4 md:mb-6">
          <Typography
            variant="h5"
            sx={{
              color: "white",
              fontWeight: "bold",
              fontSize: { xs: "1.25rem", md: "1.5rem" },
            }}
          >
            {title}
          </Typography>
          <Button
            onClick={onClose}
            sx={{
              color: "white",
              "&:hover": { color: "#CEABB1" },
              minWidth: "auto",
              p: 0.5,
            }}
          >
            <IconX size={24} />
          </Button>
        </div>

        {/* Content */}
        <div className="h-[calc(100%-80px)] overflow-y-auto overflow-x-hidden">{children}</div>
      </motion.div>
    </>
  );
};

export default SlideInSidebar;
