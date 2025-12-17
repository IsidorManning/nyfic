"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useCallback,
  useLayoutEffect,
  type ReactNode,
  type MouseEvent as ReactMouseEvent,
} from "react";
import { IconX } from "@tabler/icons-react";
import { motion } from "framer-motion";
import { Button, Typography } from "@mui/material";
import clsx from "clsx";

type SlideInSidebarProps = {
  isOpen: boolean;
  onClose?: () => void;
  title?: ReactNode;
  children: ReactNode;
  width?: string;
  position?: "left" | "right";
  keepMounted?: boolean;
  backdrop?: boolean;
  docked?: boolean;
  collapsedWidth?: number;
  resizable?: boolean;
  minWidthPx?: number;
  maxWidthPx?: number;
  defaultWidthPx?: number;
  onWidthChange?: (width: number) => void;
  onResizingChange?: (resizing: boolean) => void;
  className?: string;
  paddingClassName?: string;
  showHeader?: boolean;
  contentClassName?: string;
  navbarAware?: boolean;
  offsetTop?: number;
  hideWhenClosed?: boolean;
  contentRef?: (node: HTMLDivElement | null) => void;
};

const SlideInSidebar: React.FC<SlideInSidebarProps> = ({
  isOpen,
  onClose,
  title = "",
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
  onResizingChange,
  className = "",
  paddingClassName = "",
  showHeader = true,
  contentClassName = "",
  navbarAware = true,
  offsetTop = 0,
  hideWhenClosed = false,
  contentRef,
}) => {
  const sidebarRef = useRef<HTMLDivElement | null>(null);
  const navbarOffsetRef = useRef<string>("0px");
  const offsetFrameRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const startWidthRef = useRef(defaultWidthPx);
  const [panelWidth, setPanelWidth] = useState(defaultWidthPx);
  const [isResizing, setIsResizing] = useState(false);

  useEffect(() => {
    setPanelWidth(defaultWidthPx);
  }, [defaultWidthPx]);

  const reservedWidth = docked ? Math.max(panelWidth, collapsedWidth) : undefined;
  const offscreenOffset = reservedWidth ?? panelWidth;

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || docked) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev || "";
    };
  }, [isOpen, docked]);

  const updateResizingState = useCallback(
    (value: boolean) => {
      setIsResizing(value);
      onResizingChange?.(value);
    },
    [onResizingChange],
  );

  const getNavbarOffset = useCallback(() => {
    if (!navbarAware) return 0;
    if (docked) {
      if (isOpen) {
        return reservedWidth ?? collapsedWidth ?? 0;
      }
      if (hideWhenClosed) return 0;
      return collapsedWidth ?? 0;
    }
    if (!isOpen) return 0;
    return offscreenOffset ?? 0;
  }, [navbarAware, docked, reservedWidth, collapsedWidth, isOpen, hideWhenClosed, offscreenOffset]);

  const offsetVariable =
    position === "right"
      ? "--slidein-sidebar-offset-right"
      : "--slidein-sidebar-offset";

  const scheduleNavbarOffsetUpdate = useCallback(() => {
    if (!navbarAware) return;
    if (offsetFrameRef.current) return;
    offsetFrameRef.current = requestAnimationFrame(() => {
      offsetFrameRef.current = null;
      const amount = `${getNavbarOffset()}px`;
      if (amount === navbarOffsetRef.current) return;
      navbarOffsetRef.current = amount;
      document.documentElement.style.setProperty(offsetVariable, amount);
    });
  }, [getNavbarOffset, navbarAware, offsetVariable]);

  useLayoutEffect(() => {
    if (!navbarAware) return undefined;
    scheduleNavbarOffsetUpdate();
    window.addEventListener("resize", scheduleNavbarOffsetUpdate);
    return () => {
      window.removeEventListener("resize", scheduleNavbarOffsetUpdate);
      if (offsetFrameRef.current) {
        cancelAnimationFrame(offsetFrameRef.current);
        offsetFrameRef.current = null;
      }
      const current = document.documentElement.style.getPropertyValue(offsetVariable);
      if (current === navbarOffsetRef.current) {
        document.documentElement.style.setProperty(offsetVariable, "0px");
      }
    };
  }, [navbarAware, offsetVariable, scheduleNavbarOffsetUpdate]);

  useEffect(() => {
    scheduleNavbarOffsetUpdate();
  }, [panelWidth, isOpen, docked, scheduleNavbarOffsetUpdate]);

  const resize = useCallback(
    (nextWidth: number) => {
      const clamped = Math.min(maxWidthPx, Math.max(minWidthPx, nextWidth));
      setPanelWidth(clamped);
      onWidthChange?.(clamped);
    },
    [maxWidthPx, minWidthPx, onWidthChange],
  );

  const handleResizeStart = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!resizable || (docked && !isOpen)) return;
    updateResizingState(true);
    startXRef.current = event.clientX;
    startWidthRef.current = panelWidth;
    document.body.style.userSelect = "none";
  };

  useEffect(() => {
    if (!isResizing) return;
    const handleMove = (event: MouseEvent) => {
      const delta =
        position === "right"
          ? startXRef.current - event.clientX
          : event.clientX - startXRef.current;
      resize(startWidthRef.current + delta);
    };
    const stop = () => {
      updateResizingState(false);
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
  }, [isResizing, position, resize, updateResizingState]);

  if (!keepMounted && !isOpen && !docked) return null;

  const collapsedGap = docked ? Math.max(collapsedWidth ?? 0, 0) : 0;
  const hiddenDistance = docked
    ? Math.max((reservedWidth ?? panelWidth) - collapsedGap, 0)
    : undefined;
  const hiddenX = docked
    ? position === "right"
      ? hiddenDistance ?? 0
      : -(hiddenDistance ?? 0)
    : position === "right"
      ? "100%"
      : "-100%";
  const animationProps = {
    x: isOpen ? 0 : hiddenX,
  };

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
        aria-hidden={!isOpen && !docked}
        initial={false}
        animate={animationProps}
        transition={{
          x: { type: "spring", damping: 28, stiffness: 320 },
        }}
        className={clsx(
          "fixed top-0 h-full z-[105] bg-black border-theme overflow-hidden",
          width,
          position === "right" ? "right-0 border-l" : "left-0 border-r",
          docked
            ? "pointer-events-auto"
            : isOpen
              ? "pointer-events-auto"
              : "pointer-events-none",
          isOpen ? "p-4 md:p-6" : "!px-0",
          paddingClassName,
          className,
        )}
        style={{
          top: offsetTop,
          height: `calc(100% - ${offsetTop}px)`,
          display: shouldHide ? "none" : undefined,
          width: docked ? `${reservedWidth ?? panelWidth}px` : undefined,
          cursor: isResizing ? "col-resize" : undefined,
          borderWidth: shouldHide ? 0 : undefined,
          willChange: "transform",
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
          ref={contentRef}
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
