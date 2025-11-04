"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ensureOnboardingRow,
  markOnboardingCompleted,
  markOnboardingStep,
  normalizeOnboardingRow,
  recordOnboardingPrompt,
  recordOnboardingReminder,
  type NormalizedOnboardingProgress,
  type OnboardingStep,
  type UserOnboardingRow,
} from "@/lib/services/onboardingProgress";

interface UseOnboardingProgressResult {
  loading: boolean;
  loaded: boolean;
  error: unknown;
  progress: NormalizedOnboardingProgress;
  refresh: () => Promise<void>;
  completeStep: (step: OnboardingStep, payload?: Record<string, unknown>) => Promise<void>;
  markReminder: () => Promise<void>;
  markPrompted: () => Promise<void>;
  markComplete: () => Promise<void>;
}

const EMPTY_PROGRESS: NormalizedOnboardingProgress = {
  steps: {
    feedback: {
      completed: false,
      completedAt: null,
      answerOption: "",
      otherText: "",
      remindCount: 0,
      lastPromptedAt: null,
    },
    topic: {
      completed: false,
      completedAt: null,
    },
    session: {
      completed: false,
      completedAt: null,
    },
    stats: {
      completed: false,
      completedAt: null,
    },
  },
  remindCount: 0,
  completedAt: null,
  isComplete: false,
  raw: null,
};

const mergePayload = (payload?: Record<string, unknown>) => payload ?? {};

const mergeRows = (
  prev: UserOnboardingRow | null,
  next: UserOnboardingRow | null,
): UserOnboardingRow | null => {
  if (!prev && !next) return null;
  return { ...(prev ?? {}), ...(next ?? {}) } as UserOnboardingRow;
};

export default function useOnboardingProgress(user: User | null): UseOnboardingProgressResult {
  const userId = user?.id ?? null;
  const [raw, setRaw] = useState<NormalizedOnboardingProgress["raw"]>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    if (!userId) {
      setRaw(null);
      setLoaded(true);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const row = await ensureOnboardingRow(userId);
      setRaw(row);
    } catch (err) {
      console.error("Failed to load onboarding progress", err);
      setError(err);
    } finally {
      setLoading(false);
      setLoaded(true);
    }
  }, [userId]);

  useEffect(() => {
    void load();
  }, [load]);

  const progress = useMemo(() => normalizeOnboardingRow(raw), [raw]);

  const refresh = useCallback(async () => {
    await load();
  }, [load]);

  const completeStep = useCallback(
    async (step: OnboardingStep, payload?: Record<string, unknown>) => {
      if (!userId) return;
      const merged = mergePayload(payload);
      const updated = await markOnboardingStep(userId, step, merged);
      if (updated) {
        setRaw((prev) => mergeRows(prev, updated));
      }
    },
    [userId],
  );

  const markReminder = useCallback(async () => {
    if (!userId) return;
    const updated = await recordOnboardingReminder(userId);
    if (updated) {
      setRaw((prev) => mergeRows(prev, updated));
    }
  }, [userId]);

  const markPrompted = useCallback(async () => {
    if (!userId) return;
    const updated = await recordOnboardingPrompt(userId);
    if (updated) {
      setRaw((prev) => mergeRows(prev, updated));
    }
  }, [userId]);

  const markComplete = useCallback(async () => {
    if (!userId) return;
    const updated = await markOnboardingCompleted(userId);
    if (updated) {
      setRaw((prev) => mergeRows(prev, updated));
    }
  }, [userId]);

  return {
    loading,
    loaded,
    error,
    progress,
    refresh,
    completeStep,
    markReminder,
    markPrompted,
    markComplete,
  };
}
