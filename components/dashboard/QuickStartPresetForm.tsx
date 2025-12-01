"use client";

import React, { useMemo, useState } from "react";
import { IconButton } from "@mui/material";
import { IconStar, IconStarFilled } from "@tabler/icons-react";
import {
  CustomButton,
  CustomDropdown,
  CustomTextField,
  CustomCheckbox,
  CustomNumberField,
} from "@/components/ui";
import { useTopics } from "@/lib/hooks/useTopics";
import { useAuth } from "@/lib/AuthContext";
import CustomTooltip from "@/components/CustomTooltip";

export type QuickStartPresetFormValues = {
  label: string;
  durationMinutes: number;
  topicId: string | null;
  topicName: string;
  mode: string;
  notes: string;
  isFavorite: boolean;
  makePrimary: boolean;
};

type QuickStartPresetFormState = Omit<QuickStartPresetFormValues, "durationMinutes"> & {
  durationMinutes: number | "";
};

type QuickStartPresetFormProps = {
  initialValues?: Partial<QuickStartPresetFormValues> | undefined;
  isSubmitting?: boolean;
  submitLabel?: string;
  includePrimaryOption?: boolean;
  onSubmit: (values: QuickStartPresetFormValues) => Promise<void> | void;
  onCancel: () => void;
};

const DEFAULT_VALUES: QuickStartPresetFormValues = {
  label: "",
  durationMinutes: 25,
  topicId: null,
  topicName: "",
  mode: "custom",
  notes: "",
  isFavorite: false,
  makePrimary: false,
};

const modeOptions = [
  { value: "custom", label: "Custom timer" },
  { value: "pomodoro", label: "Pomodoro" },
];

const QuickStartPresetForm: React.FC<QuickStartPresetFormProps> = ({
  initialValues,
  isSubmitting = false,
  submitLabel = "Save preset",
  includePrimaryOption = true,
  onSubmit,
  onCancel,
}) => {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [values, setValues] = useState<QuickStartPresetFormState>({
    ...DEFAULT_VALUES,
    ...initialValues,
    durationMinutes:
      typeof initialValues?.durationMinutes === "number"
        ? initialValues.durationMinutes
        : DEFAULT_VALUES.durationMinutes,
    isFavorite: initialValues?.isFavorite ?? DEFAULT_VALUES.isFavorite,
    makePrimary: initialValues?.makePrimary ?? DEFAULT_VALUES.makePrimary,
  });
  const [error, setError] = useState<string | null>(null);

  const topicNameById = useMemo(
    () =>
      topics.reduce<Record<string, string>>((acc, topic) => {
        if (topic.id) {
          acc[topic.id] = topic.name ? String(topic.name) : "Untitled topic";
        }
        return acc;
      }, {}),
    [topics],
  );

  const topicOptions = useMemo(
    () =>
      [
        { value: "", label: "No topic (select later)" },
        ...topics.map((topic) => ({
          value: topic.id,
          label: topic.name ?? "Untitled topic",
        })),
      ],
    [topics],
  );

  const handleChange =
    (field: keyof QuickStartPresetFormValues) =>
      (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { value } = event.target;
        setValues((prev) => ({
          ...prev,
          [field]: value,
        }));
      };

  const handleDurationChange = (nextValue: number | "") => {
    setValues((prev) => ({
      ...prev,
      durationMinutes: nextValue === "" ? "" : Number(nextValue),
    }));
  };

  const handleModeChange = (event: any) => {
    const value = event.target.value;
    setValues((prev) => ({
      ...prev,
      mode: value,
    }));
  };

  const handleTopicChange = (event: any) => {
    const value = event.target.value;
    const nextId = value === "" ? null : value;
    setValues((prev) => ({
      ...prev,
      topicId: nextId,
      topicName: nextId ? topicNameById[nextId] ?? "" : "",
    }));
  };

  const handleFavoriteToggle = () => {
    setValues((prev) => {
      const nextFavorite = !prev.isFavorite;
      return {
        ...prev,
        isFavorite: nextFavorite,
        makePrimary: nextFavorite ? prev.makePrimary : false,
      };
    });
  };

  const handlePrimaryToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
    const checked = event.target.checked;
    setValues((prev) => ({
      ...prev,
      makePrimary: checked,
      isFavorite: checked ? true : prev.isFavorite,
    }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedLabel = values.label.trim();
    const rawDuration = typeof values.durationMinutes === "number" ? values.durationMinutes : 0;
    const normalizedDuration = Math.max(1, Math.round(rawDuration || 0));

    if (!trimmedLabel) {
      setError("Give this preset a name so you can find it later.");
      return;
    }

    if (!Number.isFinite(normalizedDuration) || normalizedDuration <= 0) {
      setError("Duration must be at least 1 minute.");
      return;
    }

    setError(null);
    try {
      await onSubmit({
        ...values,
        label: trimmedLabel,
        durationMinutes: normalizedDuration,
      });
    } catch (err: any) {
      const message =
        err?.message ??
        (typeof err === "string"
          ? err
          : "We could not save the preset. Please try again.");
      setError(message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 text-[var(--color-text-primary)]">
      <div className="space-y-2">
        <CustomTextField
          label="Preset name"
          value={values.label}
          onChange={handleChange("label")}
          required
          fullWidth
        />
        <p className="text-xs text-[var(--color-text-secondary)]">
          Pick something descriptive like &ldquo;Morning Deep Work&rdquo;.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <CustomNumberField
          label="Duration (minutes)"
          value={values.durationMinutes}
          onChange={handleDurationChange}
          min={1}
          step={1}
          placeholder="25"
        />
        <CustomDropdown
          label="Mode"
          value={values.mode}
          onChange={handleModeChange}
          options={modeOptions}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <CustomDropdown
            label="Topic"
            value={values.topicId ?? ""}
            onChange={handleTopicChange}
            options={topicOptions}
          />
        </div>

        <div
          className="flex h-full flex-col gap-3 rounded-2xl border px-4 py-4"
          style={{
            borderColor: "var(--color-border-subtle)",
            background: "var(--surface-panel)",
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold">Favorite</p>
              <CustomTooltip
                content="Pin this preset in the Quick Start list."
                icon
                iconSize={16}
                iconClassName="text-white/60 hover:text-white"
                triggerClassName="text-white/60 hover:text-white transition"
              />
            </div>
            <IconButton
              aria-label="Toggle favorite"
              onClick={handleFavoriteToggle}
              sx={{
                color: values.isFavorite ? "#CEABB1" : "var(--color-text-tertiary)",
                backgroundColor: "rgba(255,255,255,0.04)",
                "&:hover": {
                  backgroundColor: "rgba(206,171,177,0.15)",
                },
              }}
            >
              {values.isFavorite ? <IconStarFilled size={18} /> : <IconStar size={18} />}
            </IconButton>
          </div>

          {includePrimaryOption && (
            <label className="flex items-start gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--surface-muted)] px-3 py-2 text-sm">
              <CustomCheckbox checked={values.makePrimary} onChange={handlePrimaryToggle} />
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-[var(--color-text-primary)]">Set as main Quick Start</p>
                  <CustomTooltip
                    content="Your primary preset is listed first and auto-selected."
                    icon
                    iconSize={16}
                    iconClassName="text-white/60 hover:text-white"
                    triggerClassName="text-white/60 hover:text-white transition"
                  />
                </div>
              </div>
            </label>
          )}
        </div>
      </div>

      <CustomTextField
        label="Notes (optional)"
        multiline
        minRows={3}
        value={values.notes}
        onChange={handleChange("notes")}
      />

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <CustomButton
          type="button"
          variant="outlined"
          onClick={onCancel}
          sx={{
            borderColor: "#3b3b3b",
            color: "#e0e0e0",
            "&:hover": { borderColor: "#CEABB1", color: "#fff" },
          }}
        >
          Cancel
        </CustomButton>
        <CustomButton
          type="submit"
          disabled={isSubmitting}
          sx={{
            bgcolor: "#CEABB1",
            borderColor: "#CEABB1",
            color: "#1a1a1a",
            fontWeight: 600,
            "&:hover": { opacity: 0.9, bgcolor: "#CEABB1" },
          }}
        >
          {isSubmitting ? "Saving..." : submitLabel}
        </CustomButton>
      </div>
    </form>
  );
};

export default QuickStartPresetForm;
