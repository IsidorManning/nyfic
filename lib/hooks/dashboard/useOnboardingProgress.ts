"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import {
  ensureOnboardingRow,
  markOnboardingCompleted,
  markOnboardingStep,
  markOnboardingSteps,
  recordOnboardingPrompt,
  recordOnboardingReminder,
} from "@/lib/services/onboardingProgress";
import type { StepPayload } from "@/lib/services/onboardingProgress";
import {
  normalizeOnboardingRow,
  type NormalizedOnboardingProgress,
  type OnboardingStep,
  type UserOnboardingRow,
} from "@/lib/types/onboarding";
import { useDemoData } from "@/lib/demo/DemoDataContext";

interface UseOnboardingProgressResult {
  loading: boolean;
  loaded: boolean;
  error: unknown;
  progress: NormalizedOnboardingProgress;
  refresh: () => Promise<void>;
  completeStep: (step: OnboardingStep, payload?: Record<string, unknown>) => Promise<void>;
  completeSteps: (steps: Partial<Record<OnboardingStep, StepPayload>>) => Promise<void>;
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

const mergeRows = (prev: UserOnboardingRow | null, next: UserOnboardingRow | null): UserOnboardingRow | null => {
  if (!prev && !next) return null;
  return { ...(prev ?? {}), ...(next ?? {}) } as UserOnboardingRow;
};

export default function useOnboardingProgress(
  user: User | null,
  initialProgress: NormalizedOnboardingProgress | null = null,
): UseOnboardingProgressResult {
  const userId = user?.id ?? null;
  const demoData = useDemoData();
  const resolvedInitialProgress = demoData?.dashboardOnboarding ?? initialProgress;
  const [raw, setRaw] = useState<NormalizedOnboardingProgress["raw"]>(
    resolvedInitialProgress?.raw ?? null,
  );
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(Boolean(resolvedInitialProgress));
  const [error, setError] = useState<unknown>(null);
  const initialHydratedRef = useRef<boolean>(Boolean(resolvedInitialProgress));

  useEffect(() => {
    if (resolvedInitialProgress) {
      initialHydratedRef.current = false;
    }
  }, [resolvedInitialProgress]);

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
    if (resolvedInitialProgress && !initialHydratedRef.current) {
      setRaw(resolvedInitialProgress.raw ?? null);
      setLoaded(true);
      setLoading(false);
      initialHydratedRef.current = true;
      return;
    }
    if (!userId) {
      setRaw(null);
      setLoaded(true);
      setLoading(false);
      initialHydratedRef.current = false;
      return;
    }
    void load();
  }, [userId, resolvedInitialProgress, load]);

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

  const completeSteps = useCallback(
    async (steps: Partial<Record<OnboardingStep, StepPayload>>) => {
      if (!userId) return;
      const updated = await markOnboardingSteps(userId, steps);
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
    completeSteps,
    markReminder,
    markPrompted,
    markComplete,
  };
}
