"use client";

import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";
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
} from "@/components/ui";
import SlideInSidebar from "@/components/SlideInSidebar";
import FieldSelector from "./FieldSelector";
import type { TopicRecord } from "@/lib/hooks/useTopics";

const ACCENT_MAP = {
  pink: "#F2BDC6",
  blue: "#93C5FD",
  mint: "#6EE7B7",
  yellow: "#FCD34D",
  violet: "#C4B5FD",
  amber: "#FBBF24",
} as const;

const COLOR_OPTIONS = Object.keys(ACCENT_MAP) as Array<keyof typeof ACCENT_MAP>;

type AccentKey = keyof typeof ACCENT_MAP;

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

type TopicFormState = Omit<TopicFormSubmitData, "weekly_target_minutes"> & {
  weekly_target_minutes: number | "";
};

interface TopicSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  mode?: TopicSidebarMode;
  initialValues?: TopicRecord | null;
  onSubmit?: (data: TopicFormSubmitData) => Promise<void> | void;
  onDelete?: () => Promise<void> | void;
  error?: ReactNode;
}

const STATUS_OPTIONS = [
  { value: "not_started", label: "Not started" },
  { value: "in_progress", label: "In progress" },
  { value: "mastered", label: "Completed" },
] as const;

const createDefaultState = (): TopicFormState => ({
  name: "",
  description: "",
  field: "",
  status: "not_started",
  target_end_date: "",
  notes: "",
  knowledge_level: 5,
  emoji: "",
  accent_color: "pink",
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
    accent_color: (topic.accent_color as string) ?? "pink",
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
      await onSubmit?.({
        ...formData,
        weekly_target_minutes:
          formData.weekly_target_minutes === "" ? null : Number(formData.weekly_target_minutes),
      });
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

  const accentSwatches = useMemo(
    () =>
      COLOR_OPTIONS.map((color) => (
        <Box
          key={color}
          onClick={() => setFormData((prev) => ({ ...prev, accent_color: color }))}
          role="button"
          aria-pressed={formData.accent_color === color}
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setFormData((prev) => ({ ...prev, accent_color: color }));
            }
          }}
          sx={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            cursor: "pointer",
            border: formData.accent_color === color ? "2px solid white" : "2px solid transparent",
            backgroundColor: ACCENT_MAP[color as AccentKey],
            transition: "transform 120ms ease",
            "&:hover": { transform: "translateY(-2px)" },
          }}
        />
      )),
    [formData.accent_color],
  );

  return (
    <SlideInSidebar isOpen={isOpen} onClose={onClose} title={title}>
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
            onChange={(event) => setFormData((prev) => ({ ...prev, status: event.target.value }))}
            options={STATUS_OPTIONS}
          />

          <CustomDateField
            label="Target end date"
            value={formData.target_end_date}
            onChange={(dayjsValue) => {
              const iso = dayjsValue?.isValid?.() ? dayjsValue.toISOString() : "";
              setFormData((prev) => ({ ...prev, target_end_date: iso }));
            }}
            fullWidth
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
              onChange={(_, value) =>
                setFormData((prev) => ({ ...prev, knowledge_level: Array.isArray(value) ? value[0] : value }))
              }
              valueLabelDisplay="auto"
            />
          </div>

          <CustomDivider label="Customization" />

          <Stack spacing={2}>
            <CustomTextField
              label="Emoji icon"
              value={formData.emoji}
              onChange={(event) => setFormData((prev) => ({ ...prev, emoji: event.target.value.slice(0, 2) }))}
              placeholder="e.g. 📚"
            />

            <div>
              <CustomTypography variant="caption" sx={{ color: "text.secondary", textTransform: "uppercase" }}>
                Accent color
              </CustomTypography>
              <Box sx={{ display: "flex", gap: 1, mt: 1 }}>{accentSwatches}</Box>
            </div>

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
