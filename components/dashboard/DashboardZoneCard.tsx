"use client";

import { memo, useMemo } from "react";
import type { ReactNode } from "react";
import { IconGripVertical } from "@tabler/icons-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import type { DashboardZoneDensity, DashboardZoneId } from "@/components/customization/dashboard/dashboardConfig";

type DashboardZoneCardProps = {
  zoneId: DashboardZoneId;
  zoneTitle: string;
  density: DashboardZoneDensity;
  isEditing: boolean;
  isSelected: boolean;
  onSelect: () => void;
  children: ReactNode;
};

const densityGapClass = (density: DashboardZoneDensity) =>
  density === "compact" ? "gap-4 sm:gap-4" : "gap-6 sm:gap-6";

const DashboardZoneCard = ({
  zoneId,
  zoneTitle,
  density,
  isEditing,
  isSelected,
  onSelect,
  children,
}: DashboardZoneCardProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: zoneId,
    disabled: !isEditing,
  });

  const style = useMemo(() => {
    const translate = CSS.Transform.toString(transform);
    return {
      transform: translate,
      transition,
    };
  }, [transform, transition]);

  const haloPadding = isEditing ? 6 : 0;
  const haloBackground = isSelected
    ? "radial-gradient(circle at top, rgba(206,171,177,0.22), rgba(10,10,12,0.85))"
    : "rgba(255,255,255,0.01)";
  const haloShadow = isSelected
    ? "0 0 0 2px rgba(206,171,177,0.8), 0 25px 55px rgba(206,171,177,0.25)"
    : isEditing
      ? "0 0 0 1px rgba(255,255,255,0.1)"
      : "none";

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, position: "relative" }}
      className={clsx("w-full", isDragging ? "z-[60]" : "z-0", isEditing ? "pb-6" : "pb-0")}
    >
      {isEditing ? (
        <button
          type="button"
          className="group absolute -top-6 left-6 flex items-center gap-2 rounded-t-lg border border-white/25 bg-[#0f0f10] px-3 py-1.5 text-[10px] font-medium uppercase tracking-[0.18em] text-white/70 shadow-lg transition hover:border-white/40 transition hover:cursor-pointer"
          {...attributes}
          {...listeners}
        >
          <IconGripVertical size={16} className="text-white/60 transition group-hover:text-white" />
          <span className="tracking-[0.24em]">{zoneTitle}</span>
        </button>
      ) : null}
      <div
        role={isEditing ? "button" : undefined}
        tabIndex={isEditing ? 0 : undefined}
        className={clsx("w-full transition-all duration-200", isEditing ? "cursor-pointer" : "")}
        style={{
          outline: "none",
          borderRadius: 20,
          padding: `${haloPadding}px`,
          boxShadow: haloShadow,
          background: isEditing ? haloBackground : "transparent",
        }}
        onClick={isEditing ? onSelect : undefined}
        onKeyDown={(event) => {
          if (!isEditing) return;
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSelect();
          }
        }}
      >
        <div className={clsx("flex flex-col", densityGapClass(density))}>{children}</div>
      </div>
    </div>
  );
};

export default memo(DashboardZoneCard);
