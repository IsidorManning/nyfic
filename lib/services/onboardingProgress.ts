"use client";

import { createBrowserSupabase } from "@/lib/supabase/browser";
import {
  type LegacyFeedbackRow,
  type Nullable,
  type OnboardingStep,
  type UserOnboardingRow,
} from "@/lib/types/onboarding";

const supabase = createBrowserSupabase();
const TABLE_NAME = "user_onboarding";

const isNoRowError = (error: any) => {
  if (!error) return false;
  const code = error.code ?? error.details ?? error.message;
  return typeof code === "string" && code.includes("PGRST116");
};

const safeMaybeSingle = async <T>(
  promise: PromiseLike<{ data: any; error: any }>,
): Promise<Nullable<T>> => {
  const { data, error } = await promise;
  if (error) {
    if (isNoRowError(error)) {
      return null;
    }
    throw error;
  }
  return (data ?? null) as Nullable<T>;
};

export const fetchUserOnboarding = async (userId: string): Promise<Nullable<UserOnboardingRow>> => {
  if (!userId) return null;
  return safeMaybeSingle<UserOnboardingRow>(
    supabase.from(TABLE_NAME).select("*").eq("user_id", userId).maybeSingle(),
  );
};

export const fetchLegacyFeedback = async (userId: string): Promise<Nullable<LegacyFeedbackRow>> => {
  if (!userId) return null;
  return safeMaybeSingle<LegacyFeedbackRow>(
    supabase.from("user_feedback").select("*").eq("user_id", userId).maybeSingle(),
  );
};

export const upsertUserOnboarding = async (
  userId: string,
  payload: Partial<UserOnboardingRow>,
): Promise<Nullable<UserOnboardingRow>> => {
  if (!userId) return null;
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .upsert({ user_id: userId, ...payload }, { onConflict: "user_id" })
    .select()
    .maybeSingle();

  if (error) {
    if (isNoRowError(error)) {
      return { user_id: userId, ...payload } as UserOnboardingRow;
    }
    throw error;
  }

  return (data ?? null) as Nullable<UserOnboardingRow>;
};

export const markOnboardingCompleted = async (userId: string): Promise<Nullable<UserOnboardingRow>> =>
  upsertUserOnboarding(userId, { completed_at: new Date().toISOString() });

export interface FeedbackPayload {
  answerOption: string;
  otherText?: string;
  remindCount?: number;
  promptedAt?: string;
}

export interface StepPayload {
  completedAt?: string;
}

export const markOnboardingStep = async (
  userId: string,
  step: OnboardingStep,
  payload: FeedbackPayload | StepPayload = {},
): Promise<Nullable<UserOnboardingRow>> => {
  const now = new Date().toISOString();
  switch (step) {
    case "feedback": {
      const feedbackPayload = payload as FeedbackPayload;
      return upsertUserOnboarding(userId, {
        feedback_answer_option: feedbackPayload.answerOption ?? null,
        feedback_other_text: feedbackPayload.otherText?.trim() || null,
        feedback_answered_at: now,
        feedback_last_prompted_at: feedbackPayload.promptedAt ?? now,
        feedback_remind_count: feedbackPayload.remindCount ?? 0,
      });
    }
    case "topic": {
      return upsertUserOnboarding(userId, {
        first_topic_at: (payload as StepPayload).completedAt ?? now,
      });
    }
    case "session": {
      return upsertUserOnboarding(userId, {
        first_session_at: (payload as StepPayload).completedAt ?? now,
      });
    }
    case "stats": {
      return upsertUserOnboarding(userId, {
        first_stats_view_at: (payload as StepPayload).completedAt ?? now,
      });
    }
    default:
      return null;
  }
};

export const markOnboardingSteps = async (
  userId: string,
  steps: Partial<Record<OnboardingStep, StepPayload>>,
): Promise<Nullable<UserOnboardingRow>> => {
  if (!userId) return null;
  if (!steps || Object.keys(steps).length === 0) return null;

  const now = new Date().toISOString();
  const payload: Record<string, unknown> = { user_id: userId };

  const applyStep = (step: OnboardingStep, column: keyof UserOnboardingRow) => {
    const entry = steps[step];
    if (!entry) return;
    payload[String(column)] = entry.completedAt ?? now;
  };

  applyStep("topic", "first_topic_at");
  applyStep("session", "first_session_at");
  applyStep("stats", "first_stats_view_at");

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .upsert(payload, { onConflict: "user_id" })
    .select()
    .maybeSingle();

  if (error) {
    if (isNoRowError(error)) {
      return { user_id: userId, ...payload } as UserOnboardingRow;
    }
    throw error;
  }

  return (data ?? null) as Nullable<UserOnboardingRow>;
};

export const recordOnboardingReminder = async (userId: string, increment = 1) => {
  if (!userId) return null;
  const existing = await fetchUserOnboarding(userId);
  const currentCount = existing?.feedback_remind_count ?? 0;
  return upsertUserOnboarding(userId, {
    feedback_remind_count: currentCount + increment,
    feedback_last_prompted_at: new Date().toISOString(),
  });
};

export const recordOnboardingPrompt = async (userId: string) => {
  if (!userId) return null;
  return upsertUserOnboarding(userId, {
    feedback_last_prompted_at: new Date().toISOString(),
  });
};

export const ensureOnboardingRow = async (userId: string): Promise<Nullable<UserOnboardingRow>> => {
  const current = await fetchUserOnboarding(userId);
  if (current) return current;

  const legacy = await fetchLegacyFeedback(userId);

  if (!legacy) {
    // seed empty row
    return upsertUserOnboarding(userId, {});
  }

  const now = new Date().toISOString();

  const seeded: Partial<UserOnboardingRow> = {
    feedback_answer_option: legacy.answer_option ?? null,
    feedback_other_text: legacy.other_text ?? null,
    feedback_remind_count: legacy.remind_me_later_count ?? 0,
    feedback_last_prompted_at: legacy.updated_at ?? legacy.created_at ?? now,
  };

  if (legacy.is_answered) {
    seeded.feedback_answered_at = legacy.updated_at ?? legacy.created_at ?? now;
  }

  return upsertUserOnboarding(userId, seeded);
};
