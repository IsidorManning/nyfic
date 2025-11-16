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

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx(
        "relative w-full",
        isDragging ? "z-[60]" : "z-0",
        isEditing ? "pb-6" : "pb-0",
      )}
    >
      {isEditing ? (
        <button
          type="button"
          className="group absolute -top-4 left-0 flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.15em] text-white/70 transition hover:border-white/40 hover:bg-white/10"
          {...attributes}
          {...listeners}
        >
          <IconGripVertical size={16} className="text-white/60 transition group-hover:text-white" />
          <span className="text-[10px] tracking-[0.24em]">{zoneTitle}</span>
        </button>
      ) : null}
      <div
        role={isEditing ? "button" : undefined}
        tabIndex={isEditing ? 0 : undefined}
        className={clsx(
          "w-full rounded-[32px] border border-transparent px-1.5 py-1.5 transition-all duration-150",
          isEditing ? "cursor-pointer" : "",
          isSelected
            ? "ring-2 ring-[#CEABB1] shadow-[0_0_0_1px_rgba(206,171,177,0.45)]"
            : isEditing
              ? "ring-1 ring-white/10 hover:ring-white/30"
              : "ring-transparent",
        )}
        style={{
          outline: "none",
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
