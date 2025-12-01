"use client";

import React, { useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  IconPlus,
  IconRocket,
  IconSparkles,
  IconStar,
  IconStarFilled,
} from "@tabler/icons-react";
import { IconButton } from "@mui/material";
import { buildSessionLink } from "@/lib/sessions/sessionParams";
import {
  summarizePreset,
  useQuickStartPresets,
} from "@/lib/hooks/dashboard/useQuickStartPresets";
import QuickStartPresetForm, {
  type QuickStartPresetFormValues,
} from "@/components/dashboard/QuickStartPresetForm";
import ConfirmDialog from "@/components/ConfirmDialog";
import { CustomBox, CustomButton, OverlayPage, InfoDropdown, CustomToggle, StartActionButton, EditActionButton, DeleteActionButton } from "@/components/ui";
import type { StudyPresetRecord } from "@/lib/types/presets";
import CustomTooltip from "../CustomTooltip";
import { useAuth } from "@/lib/AuthContext";
import { useTopics } from "@/lib/hooks/useTopics";

type QuickStartSuggestion = {
  id: string;
  label: string;
  durationMinutes: number;
  topicId: string | null;
  topicName: string | null;
  reason?: string | null;
};

type TopicSummary = {
  topicId: string | null;
  topicName: string | null;
};

type QuickStartCardProps = {
  suggestion: QuickStartSuggestion | null;
  loadingSuggestion?: boolean;
  onRefreshSuggestion?: () => void;
  initialPresets?: StudyPresetRecord[] | null;
  initialAutoStart?: boolean | null;
};

type PresetModalState =
  | { open: false }
  | {
    open: true;
    mode: "create" | "edit";
    presetId?: string;
    initialValues?: Partial<QuickStartPresetFormValues>;
  };

type DeleteState =
  | { open: false }
  | { open: true; preset: StudyPresetRecord | null };

const MAX_QUICK_SLOTS = 3;

const QuickStartCard: React.FC<QuickStartCardProps> = ({
  suggestion,
  loadingSuggestion = false,
  onRefreshSuggestion,
  initialPresets = null,
  initialAutoStart = null,
}) => {
  const router = useRouter();
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const {
    presets,
    favorites,
    primaryPreset,
    autoStartStatus,
    autoStartEnabled,
    setAutoStart,
    createPreset,
    updatePreset,
    deletePreset,
    setFavorite,
    setPrimaryPreset,
  } = useQuickStartPresets({
    initialPresets,
    initialAutoStart,
  });

  const topicNameById = useMemo(() => {
    return topics.reduce<Record<string, string>>((acc, topic) => {
      if (topic.id) {
        acc[topic.id] = topic.name ? String(topic.name) : "Untitled topic";
      }
      return acc;
    }, {});
  }, [topics]);

  const resolveTopicName = useCallback(
    (summary: TopicSummary) => {
      if (summary.topicId) {
        return topicNameById[summary.topicId] ?? summary.topicName;
      }
      return summary.topicName;
    },
    [topicNameById],
  );

  const [modalState, setModalState] = useState<PresetModalState>({ open: false });
  const [deleteState, setDeleteState] = useState<DeleteState>({ open: false });
  const [isSubmitting, setSubmitting] = useState(false);
  const [suggestionSaving, setSuggestionSaving] = useState(false);

  const quickLaunchPresets = useMemo(() => {
    const seen = new Set<string>();
    const ordered: StudyPresetRecord[] = [];
    if (primaryPreset) {
      ordered.push(primaryPreset);
      seen.add(primaryPreset.id);
    }
    favorites.forEach((preset) => {
      if (!seen.has(preset.id)) {
        ordered.push(preset);
        seen.add(preset.id);
      }
    });
    if (ordered.length < MAX_QUICK_SLOTS) {
      presets.forEach((preset) => {
        if (ordered.length >= MAX_QUICK_SLOTS) return;
        if (!seen.has(preset.id)) {
          ordered.push(preset);
          seen.add(preset.id);
        }
      });
    }
    return ordered.slice(0, MAX_QUICK_SLOTS);
  }, [primaryPreset, favorites, presets]);

  const launchSession = (input: StudyPresetRecord | QuickStartSuggestion, from: string) => {
    let summary: QuickStartSuggestion | ReturnType<typeof summarizePreset>;
    let topicName: string | null = null;
    if ("user_id" in input) {
      summary = summarizePreset(input);
      topicName = resolveTopicName(summary) ?? null;
    } else {
      summary = input;
      topicName = summary.topicName ?? null;
    }
    const duration = summary.durationMinutes ?? 25;
    const href = buildSessionLink({
      durationSec: Math.max(60, Math.round(duration * 60)),
      topicId: summary.topicId ?? null,
      topicName,
      autostart: autoStartEnabled,
      from,
    });
    router.push(href);
  };

  const openCreateModal = (initialValues?: Partial<QuickStartPresetFormValues>) => {
    if (initialValues) {
      setModalState({ open: true, mode: "create", initialValues });
      return;
    }
    setModalState({ open: true, mode: "create" });
  };

  const openEditModal = (preset: StudyPresetRecord) => {
    const summary = summarizePreset(preset);
    const topicDisplayName = resolveTopicName(summary);
    setModalState({
      open: true,
      mode: "edit",
      presetId: preset.id,
      initialValues: {
        label: summary.label,
        durationMinutes: summary.durationMinutes,
        topicId: summary.topicId,
        topicName: topicDisplayName ?? "",
        mode: summary.mode,
        notes: summary.notes ?? "",
        isFavorite: preset.is_favorite,
        makePrimary: preset.is_primary_quick_start,
      },
    });
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setModalState({ open: false });
  };

  const handleSubmitPreset = async (values: QuickStartPresetFormValues) => {
    setSubmitting(true);
    const normalizedTopicName = values.topicName?.trim() ?? "";
    try {
      if (modalState.open && modalState.mode === "edit" && modalState.presetId) {
        const target = presets.find((preset) => preset.id === modalState.presetId);
        const baseMetadata: Record<string, any> = { ...(target?.metadata ?? {}) };
        if ("topicName" in baseMetadata) delete baseMetadata.topicName;

        await updatePreset(modalState.presetId, {
          label: values.label,
          durationMinutes: values.durationMinutes,
          topicId: values.topicId,
          topicName: normalizedTopicName || null,
          mode: values.mode,
          notes: values.notes,
          metadata: baseMetadata,
          isFavorite: values.isFavorite,
        });

        if (values.makePrimary) {
          await setPrimaryPreset(modalState.presetId);
        }
      } else {
        const created = await createPreset({
          label: values.label,
          durationMinutes: values.durationMinutes,
          topicId: values.topicId,
          topicName: normalizedTopicName || null,
          mode: values.mode,
          notes: values.notes,
          isFavorite: values.isFavorite,
          makePrimary: values.makePrimary,
          metadata: normalizedTopicName ? { topicName: normalizedTopicName } : null,
        });
        if (created && values.makePrimary) {
          await setPrimaryPreset(created.id);
        }
      }
      setModalState({ open: false });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveSuggestionAsPreset = async () => {
    if (!suggestion) return;
    setSuggestionSaving(true);
    try {
      const created = await createPreset({
        label: suggestion.label,
        durationMinutes: suggestion.durationMinutes,
        topicId: suggestion.topicId,
        topicName: suggestion.topicName ?? null,
        isFavorite: false,
        metadata: { topicName: suggestion.topicName ?? null, sourceId: suggestion.id },
        source: "suggestion",
      });
      if (created) openEditModal(created);
    } finally {
      setSuggestionSaving(false);
    }
  };

  const handleDeletePreset = async () => {
    if (!deleteState.open || !deleteState.preset) return;
    try {
      await deletePreset(deleteState.preset.id);
      setDeleteState({ open: false });
    } catch (error) {
      console.error("Failed to delete preset:", error);
    }
  };

  const quickLaunchCards: QuickCardConfig[] = [];
  quickLaunchPresets.forEach((preset, index) => {
    const summary = summarizePreset(preset);
    const topicDisplayName = resolveTopicName(summary);
    const card: QuickCardConfig = {
      key: preset.id,
      label: summary.label,
      subtitle: `${topicDisplayName ?? "Any topic"} • ${summary.durationMinutes} min`,
      onClick: () => launchSession(preset, `dash-quick-${index}`),
    };
    if (preset.id === primaryPreset?.id) {
      card.badge = "Main";
    }
    quickLaunchCards.push(card);
  });

  if (quickLaunchCards.length === 0 && suggestion) {
    const suggestionSubtitle = suggestion.topicName
      ? `${suggestion.topicName} • ${suggestion.durationMinutes} min`
      : `${suggestion.durationMinutes} min recommended`;
    quickLaunchCards.push({
      key: suggestion.id,
      label: suggestion.label,
      subtitle: suggestionSubtitle,
      badge: "Idea",
      onClick: () => launchSession(suggestion, "dash-quick-suggestion"),
    });
  }

  const quickStartTagline = quickLaunchCards.length
    ? "Pin your go-to study flows for instant launches."
    : "Star a preset or create one to see it here.";

  const presetsHeading = `Presets (${presets.length})`;
  const autoStartDescription = autoStartEnabled
    ? "Sessions begin as soon as you open a preset."
    : "We’ll wait until you hit start.";

  const isPresetModalOpen = modalState.open;
  const presetModalTitle = modalState.open
    ? modalState.mode === "edit"
      ? "Edit preset"
      : "Create preset"
    : "Create preset";

  return (
    <CustomBox
      component="section"
      bordered
      className="text-[var(--color-text-primary)]"
      sx={{
        px: { xs: 3, sm: 4 },
        py: { xs: 4, sm: 5 },
        borderColor: "var(--color-border-strong)",
        background: "linear-gradient(140deg, var(--surface-raised), var(--surface-panel))",
        boxShadow: "var(--shadow-soft)",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        flexGrow: 1,
      }}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-[var(--color-text-primary)]">Quick Start</h2>
          <p className="text-sm text-[var(--color-text-secondary)]">{quickStartTagline}</p>
        </div>
        <div className="flex items-center justify-center">
          <span className="text-white font-medium flex items-center gap-1">
            Autostart
            <CustomTooltip content={autoStartDescription} icon className="ml-2" />
          </span>
          <CustomToggle
            checked={autoStartEnabled}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              void setAutoStart(event.target.checked)
            }
            disabled={autoStartStatus === "pending"}
          />
        </div>
      </header>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {quickLaunchCards.map(({ key, ...card }) => (
          <QuickLaunchButton key={key} {...card} />
        ))}

        <QuickLaunchAddCard onClick={() => openCreateModal()} />
      </div>
      {!quickLaunchCards.length && (
        <p className="mt-4 text-sm text-[var(--color-text-secondary)]">
          You haven’t starred any presets yet. Use the star icon when editing or below to pin your
          favorite routines.
        </p>
      )}

      <InfoDropdown
        title="More options"
        subtitle="Create, favorite, and organize your quick start presets."
        tone="raised"
        className="mt-6"
        headerClassName="px-0 py-3"
        contentClassName="px-0 pt-4"
      >
        <div className="space-y-6">
          <section className="space-y-3 rounded-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-semibold text-[var(--color-text-primary)]">
                {presetsHeading}
              </h3>
              <div className="flex items-center gap-3 text-sm text-[var(--color-text-secondary)]">
                <CustomButton
                  type="button"
                  variant="outlined"
                  onClick={() => openCreateModal()}
                  sx={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 0.5,
                    borderColor: "var(--color-border-subtle)",
                    color: "var(--color-text-primary)",
                    backgroundColor: "transparent",
                    borderRadius: 999,
                    px: 1.5,
                    py: 0.5,
                    fontSize: 13,
                    "&:hover": {
                      borderColor: "var(--color-border-strong)",
                      color: "var(--color-text-primary)",
                    },
                  }}
                >
                  <IconPlus size={16} />
                  Create preset
                </CustomButton>
              </div>
            </div>

            {suggestion && (
              <div
                className="rounded-2xl border p-4"
                style={{
                  borderColor: "var(--color-border-subtle)",
                  background: "var(--surface-panel)",
                }}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div
                      className="rounded-full p-2 text-[var(--color-text-primary)]"
                      style={{ background: "var(--surface-hover)" }}
                    >
                      <IconSparkles size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                        {suggestion.label}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {suggestion.topicName ? `${suggestion.topicName} • ` : ""}
                        {suggestion.durationMinutes} min
                      </p>
                      {suggestion.reason && (
                        <p className="text-xs text-[var(--color-text-tertiary)]">
                          {suggestion.reason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <CustomButton
                      onClick={() => launchSession(suggestion, "dash-suggestion")}
                      disabled={loadingSuggestion}
                      sx={{
                        bgcolor: "#CEABB1",
                        borderColor: "#CEABB1",
                        color: "#201919",
                        "&:hover": { opacity: 0.9, bgcolor: "#CEABB1" },
                      }}
                    >
                      Start
                    </CustomButton>
                    <button
                      type="button"
                      className="text-xs text-[var(--color-text-secondary)] underline-offset-2 transition-colors hover:text-[var(--color-text-primary)]"
                      onClick={handleSaveSuggestionAsPreset}
                      disabled={suggestionSaving}
                    >
                      {suggestionSaving ? "Saving..." : "Save preset"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {presets.length === 0 && (
                <p
                  className="rounded-xl border border-dashed p-4 text-sm text-[var(--color-text-secondary)]"
                  style={{
                    borderColor: "var(--color-border-subtle)",
                    background: "var(--surface-panel)",
                  }}
                >
                  No presets yet. Create one to keep your favorite workflows handy.
                </p>
              )}
              {presets.map((preset) => {
                const summary = summarizePreset(preset);
                const topicDisplayName = resolveTopicName(summary);
                return (
                  <div
                    key={preset.id}
                    className="flex flex-col gap-3 rounded-2xl border p-4 md:flex-row md:items-center md:justify-between"
                    style={{
                      borderColor: "var(--color-border-subtle)",
                      background: "var(--surface-muted)",
                    }}
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-semibold">{summary.label}</p>
                        {preset.is_primary_quick_start && (
                          <Badge icon={<IconRocket size={12} />} text="Main" />
                        )}
                        {preset.is_favorite && !preset.is_primary_quick_start && (
                          <Badge icon={<IconStar size={12} />} text="Favorite" />
                        )}
                      </div>
                      <p className="text-sm text-[var(--color-text-secondary)]">
                        {topicDisplayName ?? "Any topic"} • {summary.durationMinutes} min •{" "}
                        {summary.mode === "pomodoro" ? "Pomodoro" : "Custom"}
                      </p>
                      {summary.notes && (
                        <p className="text-xs text-[var(--color-text-tertiary)]">{summary.notes}</p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <StartActionButton
                        showLabel
                        tooltip={false}
                        label="Start"
                        onClick={() => launchSession(preset, "dash-expanded")}
                        sx={{ height: 40, minWidth: 96, px: 2 }}
                      />
                      <IconButton
                        aria-label={preset.is_favorite ? "Unfavorite preset" : "Favorite preset"}
                        onClick={() => void setFavorite(preset.id, !preset.is_favorite)}
                        sx={{
                          color: preset.is_favorite ? "#CEABB1" : "var(--color-text-tertiary)",
                          "&:hover": { color: "#CEABB1" },
                        }}
                      >
                        {preset.is_favorite ? <IconStarFilled size={20} /> : <IconStar size={20} />}
                      </IconButton>
                      <EditActionButton
                        onClick={() => openEditModal(preset)}
                        tooltip="Edit preset"
                        label="Edit preset"
                      />
                      <button
                        type="button"
                        disabled={preset.is_primary_quick_start}
                        onClick={() => void setPrimaryPreset(preset.id)}
                        className={`text-xs text-[var(--color-text-secondary)] underline-offset-2 transition-colors ${preset.is_primary_quick_start
                          ? "cursor-not-allowed opacity-60"
                          : "hover:text-[var(--color-text-primary)]"
                          }`}
                      >
                        {preset.is_primary_quick_start ? "Main preset" : "Set main"}
                      </button>
                      <DeleteActionButton
                        onClick={() => setDeleteState({ open: true, preset })}
                        tooltip="Delete preset"
                        label="Delete preset"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <footer className="flex flex-col gap-2 text-xs text-[var(--color-text-tertiary)]">
            {onRefreshSuggestion && (
              <button
                type="button"
                onClick={onRefreshSuggestion}
                className="inline-flex w-fit items-center gap-1 text-[var(--color-text-secondary)] underline-offset-2 transition-colors hover:text-[var(--color-text-primary)]"
              >
                Refresh suggestions
                <IconSparkles size={14} />
              </button>
            )}
          </footer>
        </div>
      </InfoDropdown>

      <OverlayPage isOpen={isPresetModalOpen} onClose={closeModal} title={presetModalTitle}>
        {isPresetModalOpen ? (
          <QuickStartPresetForm
            initialValues={modalState.initialValues}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmitPreset}
            onCancel={closeModal}
            submitLabel={modalState.mode === "edit" ? "Update preset" : "Save preset"}
          />
        ) : null}
      </OverlayPage>

      <ConfirmDialog
        isOpen={deleteState.open}
        onClose={() => setDeleteState({ open: false })}
        onConfirm={handleDeletePreset}
        title="Delete preset"
        message="This preset will be removed from Quick Start. This action cannot be undone."
        confirmText="Delete"
      />
    </CustomBox>
  );
};

export default QuickStartCard;
export type { QuickStartSuggestion };

const QuickLaunchButton = ({
  label,
  subtitle,
  badge,
  onClick,
}: QuickLaunchButtonProps) => (
  <CustomButton
    type="button"
    onClick={onClick}
    fullWidth
    sx={{
      display: "flex",
      flexDirection: "column",
      alignItems: "flex-start",
      justifyContent: "space-between",
      minHeight: 92,
      textAlign: "left",
      borderRadius: 2,
      borderColor: "var(--color-border-subtle)",
      background: "linear-gradient(145deg, var(--surface-muted), var(--surface-panel))",
      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.02)",
      px: 2,
      py: 2,
      color: "var(--color-text-primary)",
      "&:hover": {
        borderColor: "var(--color-border-strong)",
        transform: "translateY(-2px)",
      },
    }}
  >
    <div>
      <p className="text-sm font-semibold text-[var(--color-text-primary)]">{label}</p>
      <p className="text-xs text-[var(--color-text-secondary)]">{subtitle}</p>
      {badge && (
        <span
          className="mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-[var(--color-text-secondary)]"
          style={{ background: "var(--surface-hover)" }}
        >
          {badge}
        </span>
      )}
    </div>
  </CustomButton>
);

const QuickLaunchAddCard = ({ onClick }: { onClick: () => void }) => (
  <CustomButton
    type="button"
    onClick={onClick}
    variant="outlined"
    fullWidth
    sx={{
      display: "flex",
      flexDirection: "column",
      justifyContent: "center",
      gap: 1,
      minHeight: 92,
      textAlign: "left",
      borderRadius: 2,
      borderStyle: "dashed",
      borderColor: "var(--color-border-subtle)",
      color: "var(--color-text-secondary)",
      backgroundColor: "var(--surface-panel)",
      px: 2,
      py: 2,
      "&:hover": {
        borderColor: "var(--color-border-strong)",
        color: "var(--color-text-primary)",
      },
    }}
  >
    <div className="flex items-center gap-2 text-[var(--color-text-primary)]">
      <IconPlus size={18} />
      <span className="text-sm font-semibold">New preset</span>
    </div>
    <p className="text-xs">
      Capture a routine and pin it to your Quick Start stack for one-tap launches.
    </p>
  </CustomButton>
);

const Badge = ({ icon, text }: { icon: React.ReactNode; text: string }) => (
  <span
    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] text-[var(--color-text-secondary)]"
    style={{ background: "var(--surface-hover)" }}
  >
    {icon}
    {text}
  </span>
);

type QuickLaunchButtonProps = {
  label: string;
  subtitle: string;
  badge?: string;
  onClick: () => void;
};

type QuickCardConfig = QuickLaunchButtonProps & {
  key: string;
};
