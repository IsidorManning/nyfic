"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { IconX } from "@tabler/icons-react";
import { motion } from "framer-motion";
import { Button, Typography } from "@mui/material";
import clsx from "clsx";

const SlideInSidebar = ({
  isOpen,
  onClose,
  title,
  children,
  width = "w-full md:w-[480px]",
  position = "left",
  keepMounted = true,
  backdrop = true,
  docked = false,
  collapsedWidth = 72,
  resizable = false,
  minWidthPx = 320,
  maxWidthPx = 560,
  defaultWidthPx = 420,
  onWidthChange,
  className = "",
  showHeader = true,
  contentClassName = "",
  navbarAware = true,
  offsetTop = 0,
  hideWhenClosed = false,
}) => {
  const sidebarRef = useRef(null);
  const navbarOffsetRef = useRef("0px");
  const startXRef = useRef(0);
  const startWidthRef = useRef(defaultWidthPx);
  const [panelWidth, setPanelWidth] = useState(defaultWidthPx);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    setPanelWidth(defaultWidthPx);
  }, [defaultWidthPx]);

  const visualWidth = docked
    ? isOpen
      ? panelWidth
      : collapsedWidth
    : resizable
      ? panelWidth
      : undefined;

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  // Prevent body scroll when open (overlay mode only)
  useEffect(() => {
    if (!isOpen || docked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev || "";
    };
  }, [isOpen, docked]);

  const getNavbarOffset = useCallback(() => {
    if (!navbarAware) return 0;
    if (docked) return visualWidth ?? collapsedWidth;
    if (!isOpen) return 0;
    if (sidebarRef.current) {
      const bounds = sidebarRef.current.getBoundingClientRect();
      return Math.max(0, Math.round(bounds.width));
    }
    return panelWidth;
  }, [navbarAware, docked, visualWidth, collapsedWidth, isOpen, panelWidth]);

  const offsetVariable = position === "right" ? "--slidein-sidebar-offset-right" : "--slidein-sidebar-offset";

  // Update CSS var for navbar awareness (shifts nav + layout)
  useEffect(() => {
    if (!navbarAware) return undefined;
    const updateOffset = () => {
      const amount = `${getNavbarOffset()}px`;
      navbarOffsetRef.current = amount;
      document.documentElement.style.setProperty(offsetVariable, amount);
    };
    updateOffset();
    window.addEventListener("resize", updateOffset);
    return () => {
      window.removeEventListener("resize", updateOffset);
      const current = document.documentElement.style.getPropertyValue(offsetVariable);
      if (current === navbarOffsetRef.current) {
        document.documentElement.style.setProperty(offsetVariable, "0px");
      }
    };
  }, [getNavbarOffset, navbarAware, offsetVariable]);

  const from = position === "right" ? "100%" : "-100%";

  const resize = useCallback(
    (nextWidth) => {
      const clamped = Math.min(maxWidthPx, Math.max(minWidthPx, nextWidth));
      setPanelWidth(clamped);
      onWidthChange?.(clamped);
    },
    [maxWidthPx, minWidthPx, onWidthChange],
  );

  const handleResizeStart = (event) => {
    if (!resizable) return;
    setIsResizing(true);
    startXRef.current = event.clientX;
    startWidthRef.current = panelWidth;
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (event) => {
      const delta =
        position === "right"
          ? startXRef.current - event.clientX
          : event.clientX - startXRef.current;
      resize(startWidthRef.current + delta);
    };
    const stop = () => {
      setIsResizing(false);
      document.body.style.userSelect = "";
    };
    window.addEventListener("mousemove", handleMove);
    window.addEventListener("mouseup", stop);
    window.addEventListener("mouseleave", stop);
    return () => {
      window.removeEventListener("mousemove", handleMove);
      window.removeEventListener("mouseup", stop);
      window.removeEventListener("mouseleave", stop);
    };
  }, [isResizing, position, resize]);

  if (!keepMounted && !isOpen && !docked) return null;

  const animationProps = docked
    ? { width: visualWidth ?? collapsedWidth }
    : { x: isOpen ? 0 : from };

  const allowScroll = !docked || isOpen;
  const shouldHide = hideWhenClosed && docked && !isOpen;

  return (
    <>
      {backdrop && !docked && (
        <motion.div
          aria-hidden
          onClick={onClose}
          initial={false}
          animate={{ opacity: isOpen ? 0.5 : 0 }}
          transition={{ duration: 0.18 }}
          className={clsx(
            "fixed inset-0 z-[100] bg-black",
            isOpen ? "pointer-events-auto" : "pointer-events-none",
          )}
        />
      )}

      <motion.div
        ref={sidebarRef}
        role="dialog"
        aria-modal={!docked}
        aria-hidden={false}
        initial={false}
        animate={animationProps}
        transition={{ type: "spring", damping: 24, stiffness: 220 }}
        className={clsx(
          "fixed top-0 h-full z-[105] bg-black border-theme  md:p-6 overflow-hidden",
          width,
          position === "right" ? "right-0 border-l" : "left-0 border-r",
          docked ? "pointer-events-auto" : isOpen ? "pointer-events-auto" : "pointer-events-none",
          isOpen ? "p-4" : "!px-0",
          className,

        )}
        style={{
          top: offsetTop,
          height: `calc(100% - ${offsetTop}px)`,
          display: shouldHide ? "none" : undefined,
          width: docked || resizable ? `${visualWidth ?? panelWidth}px` : undefined,
          cursor: isResizing ? "col-resize" : undefined,
          borderWidth: shouldHide ? 0 : undefined,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {resizable && (
          <div
            className={clsx(
              "absolute top-0 bottom-0 w-2 cursor-col-resize transition-opacity hover:opacity-100",
              position === "right" ? "-left-1" : "-right-1",
              "opacity-50",
            )}
            onMouseDown={handleResizeStart}
          >
            <div className="absolute top-1/2 left-1/2 h-10 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-white/50" />
          </div>
        )}

        {showHeader && (
          <div className="mb-4 flex items-center justify-between md:mb-6">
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
        )}

        <div
          className={clsx(
            showHeader
              ? allowScroll
                ? "h-[calc(100%-80px)] overflow-y-auto overflow-x-hidden"
                : "h-[calc(100%-80px)] overflow-hidden"
              : allowScroll
                ? "h-full overflow-y-auto overflow-x-hidden"
                : "h-full overflow-hidden",
            contentClassName,
          )}
        >
          {children}
        </div>
      </motion.div>
    </>
  );
};

export default SlideInSidebar;
