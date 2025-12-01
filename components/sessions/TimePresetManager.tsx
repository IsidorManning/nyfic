"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  IconGripVertical,
  IconPlus,
  IconInfoCircle,
  IconPlayerPlay,
} from "@tabler/icons-react";
import clsx from "clsx";
import { LoadingIndicator, DeleteActionButton, StartActionButton } from "@/components/ui";
import {
  SessionTimePreset,
  formatPresetDuration,
} from "@/lib/timer/context/hooks/useSessionTimePresets";

type TimePresetManagerProps = {
  presets: SessionTimePreset[];
  loading?: boolean;
  onSelect: (seconds: number) => void;
  onAdd: (seconds: number) => Promise<unknown>;
  onDelete: (id: string) => Promise<unknown>;
  onReorder: (ids: string[]) => Promise<unknown>;
};

type PresetInputState = {
  value: string;
  error: string | null;
  saving: boolean;
};

const parseTimeInput = (rawValue: string): number | null => {
  const value = rawValue.trim().toLowerCase();
  if (!value) return null;

  const colonMatch = value.match(/^(\d{1,2})\s*:\s*(\d{1,2})$/);
  if (colonMatch) {
    const hours = parseInt(colonMatch[1] ?? "0", 10);
    const minutes = parseInt(colonMatch[2] ?? "0", 10);
    const totalMinutes = hours * 60 + minutes;
    return totalMinutes > 0 ? totalMinutes * 60 : null;
  }

  const letterMatch = value.match(/(?:(\d+)\s*h)?\s*(\d+)?\s*m?/);
  if (letterMatch && (letterMatch[1] || letterMatch[2])) {
    const hours = parseInt(letterMatch[1] ?? "0", 10);
    const minutes = parseInt(letterMatch[2] ?? "0", 10);
    const totalMinutes = hours * 60 + minutes;
    return totalMinutes > 0 ? totalMinutes * 60 : null;
  }

  if (/^\d+$/.test(value)) {
    const minutes = parseInt(value, 10);
    return minutes > 0 ? minutes * 60 : null;
  }

  return null;
};

const SortablePresetRow = ({
  preset,
  index,
  onSelect,
  onDelete,
  dragHandleProps,
  dragAttributes,
  setNodeRef,
  transform,
  transition,
  isDragging,
}: {
  preset: SessionTimePreset;
  index: number;
  onSelect: (seconds: number) => void;
  onDelete: (id: string) => void | Promise<void>;
  dragHandleProps: ReturnType<typeof useSortable>["listeners"];
  dragAttributes: ReturnType<typeof useSortable>["attributes"];
  setNodeRef: ReturnType<typeof useSortable>["setNodeRef"];
  transform: ReturnType<typeof useSortable>["transform"];
  transition: ReturnType<typeof useSortable>["transition"];
  isDragging: boolean;
}) => {
  const inlineStyle = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isTopFour = index < 4;

  return (
    <div
      ref={setNodeRef}
      style={inlineStyle}
      className={clsx(
        "flex items-center gap-3 rounded-2xl border border-white/10 px-3 py-2 transition",
        isDragging && "bg-white/5 shadow-lg",
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(preset.seconds)}
        className="flex flex-1 items-center gap-3 text-left cursor-pointer"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 font-semibold text-sm text-white/80">
          {index + 1}
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-white">{preset.label}</p>
          <p className="text-xs text-white/60">
            {formatPresetDuration(preset.seconds)}
          </p>
        </div>
      </button>
      <div className="flex items-center gap-2">
        {isTopFour ? (
          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/70">
            Sidebar
          </span>
        ) : null}
        <div className="flex items-center gap-2">
          <StartActionButton
            tooltip="Start preset"
            iconSize={14}
            bordered={false}
            onClick={() => onSelect(preset.seconds)}
          />
          <button
            type="button"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/70 hover:border-white/40 hover:text-white"
            {...dragAttributes}
            {...dragHandleProps}
          >
            <IconGripVertical size={18} />
          </button>
          <DeleteActionButton
            label="Delete preset"
            tooltip={`Delete ${preset.label}`}
            bordered
            requireConfirm
            confirmTitle="Delete this preset?"
            confirmMessage={`Remove "${preset.label}"? This cannot be undone.`}
            confirmConfirmText="Delete preset"
            onClick={() => void onDelete(preset.id)}
          />
        </div>
      </div>
    </div>
  );
};

const ManagedPresetRow = ({
  preset,
  index,
  onSelect,
  onDelete,
}: {
  preset: SessionTimePreset;
  index: number;
  onSelect: (seconds: number) => void;
  onDelete: (id: string) => Promise<void> | void;
}) => {
  const sortable = useSortable({ id: preset.id });
  const handleDelete = useCallback(() => onDelete(preset.id), [onDelete, preset.id]);

  return (
    <SortablePresetRow
      preset={preset}
      index={index}
      onSelect={onSelect}
      onDelete={handleDelete}
      dragHandleProps={sortable.listeners}
      dragAttributes={sortable.attributes}
      setNodeRef={sortable.setNodeRef}
      transform={sortable.transform}
      transition={sortable.transition}
      isDragging={sortable.isDragging}
    />
  );
};

const TimePresetManager: React.FC<TimePresetManagerProps> = ({
  presets,
  loading,
  onSelect,
  onAdd,
  onDelete,
  onReorder,
}) => {
  const [inputState, setInputState] = useState<PresetInputState>({
    value: "",
    error: null,
    saving: false,
  });
  const [actionError, setActionError] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    }),
  );

  const presetIds = useMemo(() => presets.map((preset) => preset.id), [presets]);

  const handleSubmit = async () => {
    if (inputState.saving) return;
    const seconds = parseTimeInput(inputState.value);
    if (!seconds) {
      setInputState((prev) => ({ ...prev, error: "Enter a valid time like 30, 1h 15m, or 00:45." }));
      return;
    }

    setInputState((prev) => ({ ...prev, saving: true, error: null }));
    try {
      await onAdd(seconds);
      setInputState({ value: "", error: null, saving: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to save preset.";
      setInputState((prev) => ({ ...prev, error: message, saving: false }));
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActionError(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = presetIds.indexOf(String(active.id));
    const newIndex = presetIds.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;

    const nextOrder = arrayMove(presetIds, oldIndex, newIndex);
    try {
      await onReorder(nextOrder);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to reorder presets right now.";
      setActionError(message);
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void handleSubmit();
    }
  };

  const handleDelete = useCallback(
    async (id: string) => {
      setActionError(null);
      try {
        await onDelete(id);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unable to delete preset right now.";
        setActionError(message);
      }
    },
    [onDelete],
  );

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <p className="text-sm font-semibold uppercase tracking-wide text-white/70">
          Add a time
        </p>
        <p className="text-xs text-white/60">
          Enter minutes, 1h 15m, or 00:45 to create a preset. Drag to rank them —
          the first four appear in the sidebar.
        </p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={inputState.value}
            onChange={(event) =>
              setInputState((prev) => ({ ...prev, value: event.target.value }))
            }
            onKeyDown={handleInputKeyDown}
            placeholder="e.g. 45, 1h 20m, 00:30"
            className="flex-1 rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-white/50 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleSubmit()}
            disabled={inputState.saving}
            className={clsx(
              "flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition",
              inputState.saving
                ? "bg-pink text-white/60"
                : "bg-pink text-black hover:brightness-[1.1]",
            )}
          >
            <IconPlus size={16} />
            {inputState.saving ? "Adding…" : "Add preset"}
          </button>
        </div>
        {inputState.error ? (
          <p className="mt-2 text-xs text-rose-300">{inputState.error}</p>
        ) : null}
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
        <div className="flex items-center gap-2 text-xs text-white/60">
          <IconInfoCircle size={16} />
          Drag the handle to rank presets. Tap a row to start a session from it.
        </div>
        {actionError ? (
          <p className="mt-2 text-xs text-rose-300">{actionError}</p>
        ) : null}

        <div className="mt-4 space-y-2">
          {loading ? (
            <div className="flex justify-center py-6">
              <LoadingIndicator message="Loading presets" />
            </div>
          ) : presets.length === 0 ? (
            <p className="text-sm text-white/60">
              No presets yet. Add a duration to get started.
            </p>
          ) : (
            <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
              <SortableContext items={presetIds} strategy={verticalListSortingStrategy}>
                <div className="space-y-2">
                  {presets.map((preset, index) => (
                    <ManagedPresetRow
                      key={preset.id}
                      preset={preset}
                      index={index}
                      onSelect={onSelect}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </div>
      </div>
    </div>
  );
};

export default TimePresetManager;
