"use client";

import React from "react";
import clsx from "clsx";

export type ChartTooltipSurfaceProps = React.HTMLAttributes<HTMLDivElement> & {
  /**
   * Adjust drop shadow strength. Defaults to `md`.
   */
  elevation?: "none" | "sm" | "md";
};

/**
 * Shared surface used for chart hover tooltips to keep styling consistent.
 */
const ChartTooltipSurface = React.forwardRef<HTMLDivElement, ChartTooltipSurfaceProps>(
  ({ className, children, elevation = "md", ...props }, ref) => {
    const shadowClass =
      elevation === "none"
        ? ""
        : elevation === "sm"
          ? "shadow-[0_12px_30px_rgba(0,0,0,0.35)]"
          : "shadow-[0_20px_45px_rgba(0,0,0,0.45)]";

    return (
      <div
        ref={ref}
        className={clsx(
          "rounded-xl border border-white/15 bg-[#050505]/95 px-3 py-2 text-xs text-white/90 backdrop-blur",
          "min-w-[140px] select-none",
          shadowClass,
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);

ChartTooltipSurface.displayName = "ChartTooltipSurface";

export default ChartTooltipSurface;
