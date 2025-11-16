"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  PointerSensor,
  type DragEndEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  horizontalListSortingStrategy,
  rectSortingStrategy,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import clsx from "clsx";
import MetricSlotCard from "./MetricSlotCard";
import type {
  DashboardMetricSlotId,
  MetricSlotConfig,
} from "@/components/customization/dashboard/dashboardConfig";
import type { DashboardMetricKey, DashboardMetricValues } from "./catalog";

type MetricSlotListVariant = "hero" | "summary";
type MetricSlotOrientation = "horizontal" | "vertical";

export interface MetricSlotListProps {
  slots: MetricSlotConfig[];
  metricValues: DashboardMetricValues;
  metricLoading?: Partial<Record<DashboardMetricKey, boolean>>;
  isEditing: boolean;
  selectedSlotId: DashboardMetricSlotId | null;
  onSelectSlot: (slotId: DashboardMetricSlotId) => void;
  onReorder: (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) => void;
  variant?: MetricSlotListVariant;
  orientation?: MetricSlotOrientation;
  className?: string;
}

const SortableMetricSlot = ({
  slot,
  children,
  isEditing,
}: {
  slot: MetricSlotConfig;
  children: React.ReactNode;
  isEditing: boolean;
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: slot.id,
    disabled: !isEditing,
  });

  const style = useMemo(
    () => ({
      transform: CSS.Transform.toString(transform),
      transition,
    }),
    [transform, transition],
  );

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx(isDragging ? "z-50" : "z-0")}
      {...attributes}
      {...listeners}
    >
      {children}
    </div>
  );
};

const MetricSlotList: React.FC<MetricSlotListProps> = ({
  slots,
  metricValues,
  metricLoading = {},
  isEditing,
  selectedSlotId,
  onSelectSlot,
  onReorder,
  variant = "hero",
  orientation = "horizontal",
  className,
}) => {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const handleDragEnd = (event: DragEndEvent) => {
    if (!isEditing) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    onReorder(active.id as DashboardMetricSlotId, over.id as DashboardMetricSlotId);
  };

  const strategy =
    orientation === "horizontal"
      ? horizontalListSortingStrategy
      : orientation === "vertical"
        ? verticalListSortingStrategy
        : rectSortingStrategy;

  if (!isMounted) {
    return (
      <div
        className={clsx(
          orientation === "horizontal"
            ? "grid grid-cols-2 gap-3 md:grid-cols-4"
            : "flex flex-col gap-3",
          className,
        )}
      >
        {slots.map((slot) => (
          <MetricSlotCard
            key={slot.id}
            slot={slot}
            value={metricValues[slot.metricKey]}
            loading={metricLoading[slot.metricKey]}
            isEditing={isEditing}
            isSelected={selectedSlotId === slot.id}
            onSelect={onSelectSlot}
            variant={variant}
          />
        ))}
      </div>
    );
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <SortableContext items={slots.map((slot) => slot.id)} strategy={strategy}>
        <div
          className={clsx(
            orientation === "horizontal"
              ? "grid grid-cols-2 gap-3 md:grid-cols-4"
              : "flex flex-col gap-3",
            className,
          )}
        >
          {slots.map((slot) => (
            <SortableMetricSlot key={slot.id} slot={slot} isEditing={isEditing}>
              <MetricSlotCard
                slot={slot}
                value={metricValues[slot.metricKey]}
                loading={metricLoading[slot.metricKey]}
                isEditing={isEditing}
                isSelected={selectedSlotId === slot.id}
                onSelect={onSelectSlot}
                variant={variant}
              />
            </SortableMetricSlot>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
};

export default MetricSlotList;
