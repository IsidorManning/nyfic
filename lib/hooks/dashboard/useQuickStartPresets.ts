import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { useAuth } from "@/lib/AuthContext";
import type {
  CreateStudyPresetInput,
  StudyPresetRecord,
  StudyPresetSummary,
  UpdateStudyPresetInput,
} from "@/lib/types/presets";

type PresetMutationState = "idle" | "pending" | "error";

const supabase = createBrowserSupabase();

export type UseQuickStartPresetsOptions = {
  initialPresets?: StudyPresetRecord[] | null;
  initialAutoStart?: boolean | null;
};

export type UseQuickStartPresetsResult = {
  loading: boolean;
  presets: StudyPresetRecord[];
  favorites: StudyPresetRecord[];
  primaryPreset: StudyPresetRecord | null;
  nonFavoritePresets: StudyPresetRecord[];
  autoStartEnabled: boolean;
  autoStartStatus: PresetMutationState;
  refresh: () => Promise<void>;
  setAutoStart: (value: boolean) => Promise<void>;
  createPreset: (input: CreateStudyPresetInput) => Promise<StudyPresetRecord | null>;
  updatePreset: (id: string, patch: UpdateStudyPresetInput) => Promise<void>;
  deletePreset: (id: string) => Promise<void>;
  setFavorite: (id: string, isFavorite: boolean) => Promise<void>;
  setPrimaryPreset: (id: string) => Promise<void>;
  duplicatePreset: (id: string) => Promise<StudyPresetRecord | null>;
  error: string | null;
};

const deriveSummary = (preset: StudyPresetRecord): StudyPresetSummary => {
  const topicName =
    preset.metadata?.topicName ??
    preset.metadata?.topic_name ??
    preset.metadata?.topic ??
    null;

  return {
    id: preset.id,
    label: preset.label,
    durationMinutes: preset.duration_minutes,
    topicId: preset.topic_id,
    topicName,
    mode: preset.mode,
    notes: preset.notes,
    source: preset.source,
    metadata: preset.metadata,
  };
};

const DEFAULT_AUTOSTART = true;

const safeMessage = (err: unknown): string => {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  try {
    return JSON.stringify(err);
  } catch {
    return "Unexpected error";
  }
};

export const useQuickStartPresets = (
  options: UseQuickStartPresetsOptions = {},
): UseQuickStartPresetsResult => {
  const { user } = useAuth();
  const initialPresets = options.initialPresets ?? null;
  const initialAutoStart = options.initialAutoStart;
  const hasInitialAutoStart = typeof initialAutoStart === "boolean";
  const [loading, setLoading] = useState<boolean>(false);
  const [presets, setPresets] = useState<StudyPresetRecord[]>(() => initialPresets ?? []);
  const [error, setError] = useState<string | null>(null);
  const [autoStartEnabled, setAutoStartEnabled] = useState<boolean>(
    initialAutoStart ?? DEFAULT_AUTOSTART,
  );
  const [autoStartStatus, setAutoStartStatus] = useState<PresetMutationState>("idle");
  const lastAutoStartRef = useRef<boolean>(initialAutoStart ?? DEFAULT_AUTOSTART);
  const skipPresetsFetchRef = useRef<boolean>(Boolean(initialPresets));
  const skipAutoStartFetchRef = useRef<boolean>(hasInitialAutoStart);

  const fetchAutoStart = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error: settingsError } = await supabase
        .from("user_settings")
        .select("quick_start_autostart")
        .eq("user_id", user.id)
        .maybeSingle();

      if (settingsError && (settingsError as any)?.code !== "PGRST116") {
        throw settingsError;
      }

      const value = (data?.quick_start_autostart as boolean | null | undefined) ?? DEFAULT_AUTOSTART;
      lastAutoStartRef.current = value;
      setAutoStartEnabled(value);
    } catch (err) {
      console.error("Failed to load quick start auto-start preference:", err);
    }
  }, [user]);

  const fetchPresets = useCallback(async () => {
    if (!user) {
      setPresets([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data, error: presetError } = await supabase
        .from("study_presets")
        .select("*")
        .eq("user_id", user.id)
        .order("favorite_rank", { ascending: true, nullsFirst: false })
        .order("created_at", { ascending: true });

      if (presetError) throw presetError;
      setPresets((data ?? []) as StudyPresetRecord[]);
    } catch (err) {
      const msg = safeMessage(err);
      setError(msg);
      console.error("Failed to load study presets:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      setPresets([]);
      setAutoStartEnabled(DEFAULT_AUTOSTART);
      skipPresetsFetchRef.current = Boolean(initialPresets);
      skipAutoStartFetchRef.current = hasInitialAutoStart;
      return;
    }
    if (skipPresetsFetchRef.current) {
      skipPresetsFetchRef.current = false;
    } else {
      void fetchPresets();
    }
    if (skipAutoStartFetchRef.current) {
      skipAutoStartFetchRef.current = false;
    } else {
      void fetchAutoStart();
    }
  }, [user, fetchPresets, fetchAutoStart, initialPresets, hasInitialAutoStart]);

  const refresh = useCallback(async () => {
    await Promise.all([fetchPresets(), fetchAutoStart()]);
  }, [fetchPresets, fetchAutoStart]);

  const getNextFavoriteRank = useCallback(() => {
    const ranks = presets
      .filter((preset) => preset.is_favorite && preset.favorite_rank != null)
      .map((preset) => preset.favorite_rank as number);
    if (ranks.length === 0) return 1;
    return Math.max(...ranks) + 1;
  }, [presets]);

  const setAutoStart = useCallback(
    async (value: boolean) => {
      if (!user) return;
      setAutoStartEnabled(value);
      setAutoStartStatus("pending");
      try {
        const { error: upsertError } = await supabase.from("user_settings").upsert(
          {
            user_id: user.id,
            quick_start_autostart: value,
          },
          { onConflict: "user_id", ignoreDuplicates: false },
        );
        if (upsertError) throw upsertError;
        lastAutoStartRef.current = value;
        setAutoStartStatus("idle");
      } catch (err) {
        console.error("Failed to update quick start auto-start preference:", err);
        setAutoStartEnabled(lastAutoStartRef.current);
        setAutoStartStatus("error");
      }
    },
    [user],
  );

  const createPreset = useCallback(
    async (input: CreateStudyPresetInput) => {
      if (!user) return null;
      try {
        const shouldFavorite = Boolean(input.isFavorite || input.makePrimary);
        const desiredRank = shouldFavorite
          ? input.makePrimary
            ? 1
            : getNextFavoriteRank()
          : null;

        const payload = {
          user_id: user.id,
          label: input.label,
          topic_id: input.topicId ?? null,
          mode: input.mode ?? "custom",
          duration_minutes: Math.max(1, Math.round(input.durationMinutes)),
          notes: input.notes ?? null,
          is_favorite: shouldFavorite,
          favorite_rank: desiredRank,
          is_primary_quick_start: Boolean(input.makePrimary),
          source: input.source ?? "manual",
          metadata: {
            ...((input.metadata ?? {}) as Record<string, any>),
            ...(input.topicName ? { topicName: input.topicName } : {}),
          },
        };

        if (payload.is_primary_quick_start) {
          await supabase
            .from("study_presets")
            .update({ is_primary_quick_start: false })
            .eq("user_id", user.id);
        }

        const { data, error: insertError } = await supabase
          .from("study_presets")
          .insert(payload)
          .select("*")
          .single();

        if (insertError) throw insertError;
        await fetchPresets();
        return data as StudyPresetRecord;
      } catch (err) {
        console.error("Failed to create preset:", err);
        throw err;
      }
    },
    [user, fetchPresets, getNextFavoriteRank],
  );

  const updatePreset = useCallback(
    async (id: string, patch: UpdateStudyPresetInput) => {
      if (!user) return;
      try {
        const updates: Record<string, any> = {};
        if (patch.label != null) updates.label = patch.label;
        if (patch.topicId !== undefined) updates.topic_id = patch.topicId;
        if (patch.mode != null) updates.mode = patch.mode;
        if (patch.durationMinutes != null)
          updates.duration_minutes = Math.max(1, Math.round(patch.durationMinutes));
        if (patch.notes !== undefined) updates.notes = patch.notes;
        if (patch.metadata !== undefined || patch.topicName !== undefined) {
          updates.metadata = {
            ...(patch.metadata ?? {}),
            ...(patch.topicName ? { topicName: patch.topicName } : {}),
          };
        }

        if (patch.isFavorite !== undefined) {
          const target = presets.find((preset) => preset.id === id);
          let favoriteRank = target?.favorite_rank ?? null;
          if (patch.isFavorite) {
            favoriteRank = favoriteRank ?? getNextFavoriteRank();
          } else {
            favoriteRank = null;
            updates.is_primary_quick_start = false;
          }
          updates.is_favorite = patch.isFavorite;
          updates.favorite_rank = favoriteRank;
        }

        if (Object.keys(updates).length === 0) return;

        const { error: updateError } = await supabase
          .from("study_presets")
          .update(updates)
          .eq("user_id", user.id)
          .eq("id", id);

        if (updateError) throw updateError;
        await fetchPresets();
      } catch (err) {
        console.error("Failed to update preset:", err);
        throw err;
      }
    },
    [user, fetchPresets, presets, getNextFavoriteRank],
  );

  const deletePreset = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        const { error: deleteError } = await supabase
          .from("study_presets")
          .delete()
          .eq("user_id", user.id)
          .eq("id", id);
        if (deleteError) throw deleteError;
        await fetchPresets();
      } catch (err) {
        console.error("Failed to delete preset:", err);
        throw err;
      }
    },
    [user, fetchPresets],
  );

  const setFavorite = useCallback(
    async (id: string, isFavorite: boolean) => {
      if (!user) return;
      const target = presets.find((preset) => preset.id === id);
      if (!target) return;

      try {
        const nextRank =
          target.favorite_rank != null ? target.favorite_rank : getNextFavoriteRank();
        const { error: updateError } = await supabase
          .from("study_presets")
          .update({
            is_favorite: isFavorite,
            favorite_rank: isFavorite ? nextRank : null,
            ...(isFavorite
              ? {}
              : target.is_primary_quick_start
                ? { is_primary_quick_start: false }
                : {}),
          })
          .eq("user_id", user.id)
          .eq("id", id);

        if (updateError) throw updateError;
        await fetchPresets();
      } catch (err) {
        console.error("Failed to update favorite state:", err);
        throw err;
      }
    },
    [user, presets, getNextFavoriteRank, fetchPresets],
  );

  const setPrimaryPreset = useCallback(
    async (id: string) => {
      if (!user) return;
      try {
        await supabase
          .from("study_presets")
          .update({ is_primary_quick_start: false })
          .eq("user_id", user.id);

        const target = presets.find((preset) => preset.id === id) ?? null;
        const desiredRank = (() => {
          if (target?.favorite_rank != null) return target.favorite_rank;
          return getNextFavoriteRank();
        })();

        const { error: updateError } = await supabase
          .from("study_presets")
          .update({
            is_primary_quick_start: true,
            is_favorite: true,
            favorite_rank: Math.max(1, desiredRank),
          })
          .eq("user_id", user.id)
          .eq("id", id);

        if (updateError) throw updateError;
        await fetchPresets();
      } catch (err) {
        console.error("Failed to set primary preset:", err);
        throw err;
      }
    },
    [user, fetchPresets, presets, getNextFavoriteRank],
  );

  const duplicatePreset = useCallback(
    async (id: string) => {
      if (!user) return null;
      const target = presets.find((preset) => preset.id === id);
      if (!target) return null;
      try {
        const payload = {
          user_id: user.id,
          label: `${target.label} copy`,
          topic_id: target.topic_id,
          mode: target.mode,
          duration_minutes: target.duration_minutes,
          notes: target.notes,
          is_favorite: false,
          favorite_rank: null,
          is_primary_quick_start: false,
          source: target.source,
          metadata: target.metadata,
        };

        const { data, error: insertError } = await supabase
          .from("study_presets")
          .insert(payload)
          .select("*")
          .single();

        if (insertError) throw insertError;
        await fetchPresets();
        return data as StudyPresetRecord;
      } catch (err) {
        console.error("Failed to duplicate preset:", err);
        throw err;
      }
    },
    [user, presets, fetchPresets],
  );

  const favorites = useMemo(
    () =>
      presets
        .filter((preset) => preset.is_favorite)
        .sort((a, b) => {
          const rankA = a.favorite_rank ?? Number.MAX_SAFE_INTEGER;
          const rankB = b.favorite_rank ?? Number.MAX_SAFE_INTEGER;
          if (rankA !== rankB) return rankA - rankB;
          return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        }),
    [presets],
  );

  const primaryPreset = useMemo(() => {
    const explicit = presets.find((preset) => preset.is_primary_quick_start);
    if (explicit) return explicit;
    return favorites[0] ?? null;
  }, [presets, favorites]);

  const nonFavoritePresets = useMemo(
    () =>
      presets
        .filter((preset) => !preset.is_favorite)
        .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()),
    [presets],
  );

  return {
    loading,
    presets,
    favorites,
    primaryPreset,
    nonFavoritePresets,
    autoStartEnabled,
    autoStartStatus,
    refresh,
    setAutoStart,
    createPreset,
    updatePreset,
    deletePreset,
    setFavorite,
    setPrimaryPreset,
    duplicatePreset,
    error,
  };
};

export const summarizePreset = (preset: StudyPresetRecord): StudyPresetSummary => deriveSummary(preset);
