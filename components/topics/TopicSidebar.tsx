"use client";

import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { Box, Stack } from "@mui/material";
import {
  CustomButton,
  CustomDropdown,
  CustomDateField,
  CustomTextField,
  CustomSlider,
  CustomTypography,
  CustomDivider,
  CustomMultiSelect,
  CustomNumberField,
  CustomEmojiPicker,
  CustomColorPicker,
} from "@/components/ui";
import SlideInSidebar from "@/components/SlideInSidebar";
import FieldSelector from "./FieldSelector";
import type { TopicRecord } from "@/lib/hooks/useTopics";

const ACCENT_PRESETS = {
  pink: "#F2BDC6",
  blue: "#93C5FD",
  mint: "#6EE7B7",
  yellow: "#FCD34D",
  violet: "#C4B5FD",
  amber: "#FBBF24",
} as const;

const DEFAULT_ACCENT_COLOR = ACCENT_PRESETS.pink;

type TopicSidebarMode = "create" | "edit";

export type TopicFormSubmitData = {
  name: string;
  description: string;
  field: string;
  status: string;
  target_end_date?: string;
  notes: string;
  knowledge_level: number;
  emoji?: string;
  accent_color: string;
  tags: string[];
  weekly_target_minutes: number | null;
};

type TopicFormState = {
  name: string;
  description: string;
  field: string;
  status: string;
  target_end_date: string;
  notes: string;
  knowledge_level: number;
  emoji: string;
  accent_color: string;
  tags: string[];
  weekly_target_minutes: number | "";
};

const resolveAccentColor = (value: unknown): string => {
  if (!value || typeof value !== "string") return DEFAULT_ACCENT_COLOR;
  return ACCENT_PRESETS[value as keyof typeof ACCENT_PRESETS] ?? value;
};

interface TopicSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: TopicSidebarMode;
  initialValues?: TopicRecord | null;
  onSubmit?: (data: TopicFormSubmitData) => Promise<void> | void;
  onDelete?: (() => Promise<void> | void) | undefined;
  error?: ReactNode;
}

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "mastered", label: "Completed" },
];

const createDefaultState = (): TopicFormState => ({
  name: "",
  description: "",
  field: "",
  status: "not_started",
  target_end_date: "",
  notes: "",
  knowledge_level: 5,
  emoji: "",
  accent_color: DEFAULT_ACCENT_COLOR,
  tags: [],
  weekly_target_minutes: "",
});

const coerceNumber = (value: unknown): number => {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const toFormState = (topic: TopicRecord | null): TopicFormState => {
  if (!topic) return createDefaultState();
  const theoretical = coerceNumber(topic.theoretical);
  const practical = coerceNumber(topic.practical);
  const problem = coerceNumber(topic.problem_solving);
  const recent = coerceNumber(topic.recent_practice);
  const avg = (theoretical + practical + problem + recent) / 4 || 5;

  return {
    name: (topic.name as string) ?? "",
    description: (topic.description as string) ?? "",
    field: (topic.field as string) ?? "",
    status: (topic.status as string) ?? "not_started",
    target_end_date: (topic.end_date as string) ?? "",
    notes: (topic.notes as string) ?? "",
    knowledge_level: Number.isFinite(avg) ? Math.round(avg) : 5,
    emoji: (topic.emoji as string) ?? "",
    accent_color: resolveAccentColor(topic.accent_color),
    tags: Array.isArray(topic.tags) ? (topic.tags as string[]) : [],
    weekly_target_minutes: typeof topic.weekly_target_minutes === "number" ? topic.weekly_target_minutes : "",
  };
};

const TopicSidebar = ({
  isOpen,
  onClose,
  mode = "create",
  initialValues = null,
  onSubmit,
  onDelete,
  error,
}: TopicSidebarProps) => {
  const [formData, setFormData] = useState<TopicFormState>(() => createDefaultState());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen && mode === "create") {
      setFormData(createDefaultState());
      return;
    }
    const state = initialValues ? toFormState(initialValues) : createDefaultState();
    setFormData(state);
  }, [initialValues, mode, isOpen]);

  const title = mode === "create" ? "Add New Topic" : "Edit Topic";
  const primaryLabel = mode === "create" ? "Add Topic" : "Save Changes";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      const submissionData: TopicFormSubmitData = {
        name: formData.name,
        description: formData.description,
        field: formData.field,
        status: formData.status,
        notes: formData.notes,
        knowledge_level: formData.knowledge_level,
        accent_color: formData.accent_color,
        tags: formData.tags,
        weekly_target_minutes:
          formData.weekly_target_minutes === "" ? null : Number(formData.weekly_target_minutes),
        ...(formData.target_end_date ? { target_end_date: formData.target_end_date } : {}),
        ...(formData.emoji ? { emoji: formData.emoji } : {}),
      };
      await onSubmit?.(submissionData);
      if (mode === "create") {
        setFormData(createDefaultState());
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    await onDelete?.();
  };

  return (
    <SlideInSidebar
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      navbarAware={false}
      hideWhenClosed={false}
      keepMounted
    >
      <Box component="form" onSubmit={handleSubmit} sx={{ p: 2 }}>
        <Stack spacing={3}>
          <CustomDivider label="Basics" />

          <CustomTextField
            label="Topic name"
            value={formData.name}
            onChange={(event) => setFormData((prev) => ({ ...prev, name: event.target.value }))}
            required
          />

          <CustomTextField
            label="Description"
            value={formData.description}
            onChange={(event) => setFormData((prev) => ({ ...prev, description: event.target.value }))}
            multiline
            rows={3}
          />

          <FieldSelector
            value={formData.field}
            onChange={(field) => setFormData((prev) => ({ ...prev, field }))}
            label="Field / category"
          />

          <CustomDropdown
            label="Learning status"
            value={formData.status}
            onChange={(event) => {
              const nextStatus = String(event.target.value);
              setFormData((prev) => ({ ...prev, status: nextStatus }));
            }}
            options={STATUS_OPTIONS}
          />

          <CustomDateField
            label="Target end date"
            value={formData.target_end_date}
            onChange={(dayjsValue) => {
              const iso = dayjsValue?.isValid?.() ? dayjsValue.toISOString() : "";
              setFormData((prev) => ({ ...prev, target_end_date: iso }));
            }}
          />

          <CustomTextField
            label="Notes"
            value={formData.notes}
            onChange={(event) => setFormData((prev) => ({ ...prev, notes: event.target.value }))}
            multiline
            rows={3}
          />

          <div>
            <CustomTypography variant="subtitle2" sx={{ mb: 1 }}>
              Knowledge level
            </CustomTypography>
            <CustomSlider
              min={1}
              max={10}
              step={1}
              value={formData.knowledge_level}
              onChange={(_, value) => {
                const nextValue =
                  Array.isArray(value) ? value[0] ?? 0 : typeof value === "number" ? value : 0;
                setFormData((prev) => ({ ...prev, knowledge_level: nextValue }));
              }}
              valueLabelDisplay="auto"
            />
          </div>

          <CustomDivider label="Customization" />

          <Stack spacing={2}>
            <CustomEmojiPicker
              label="Emoji icon"
              value={formData.emoji}
              onChange={(emoji) => setFormData((prev) => ({ ...prev, emoji }))}
              placeholder="e.g. 📚"
              helperText="Select an emoji to personalize this topic."
              maxLength={2}
            />

            <CustomColorPicker
              label="Accent color"
              value={formData.accent_color}
              onChange={(event) => setFormData((prev) => ({ ...prev, accent_color: event.target.value }))}
              fullWidth
            />

            <CustomMultiSelect
              label="Tags (max 3)"
              placeholder="Add a tag and press enter"
              helperText="You can add up to 3 tags"
              value={formData.tags}
              limit={3}
              onChange={(tags) => setFormData((prev) => ({ ...prev, tags }))}
            />

            <CustomNumberField
              label="Weekly target (minutes)"
              value={formData.weekly_target_minutes}
              onChange={(next) => setFormData((prev) => ({ ...prev, weekly_target_minutes: next }))}
              placeholder="e.g. 180"
              min={0}
              step={15}
            />
          </Stack>

          {error ? (
            <CustomTypography color="error" variant="body2">
              {error}
            </CustomTypography>
          ) : null}

          <Stack direction="row" spacing={2}>
            <CustomButton type="submit" fullWidth disabled={saving} sx={{ bgcolor: "#CEABB1", color: "black" }}>
              {primaryLabel}
            </CustomButton>
            {mode === "edit" && onDelete ? (
              <CustomButton
                fullWidth
                variant="outlined"
                onClick={handleDelete}
                sx={{ borderColor: "rgba(255,0,0,0.5)", color: "white" }}
              >
                Delete
              </CustomButton>
            ) : null}
          </Stack>
        </Stack>
      </Box>
    </SlideInSidebar>
  );
};

export default TopicSidebar;
