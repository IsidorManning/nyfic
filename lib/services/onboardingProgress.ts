"use client";

import { createBrowserSupabase } from "@/lib/supabase/browser";

type Nullable<T> = T | null;

export type OnboardingStep = "feedback" | "topic" | "session" | "stats";

export interface UserOnboardingRow {
  user_id: string;
  feedback_answer_option?: Nullable<string>;
  feedback_other_text?: Nullable<string>;
  feedback_remind_count?: number;
  feedback_answered_at?: Nullable<string>;
  feedback_last_prompted_at?: Nullable<string>;
  first_topic_at?: Nullable<string>;
  first_session_at?: Nullable<string>;
  first_stats_view_at?: Nullable<string>;
  completed_at?: Nullable<string>;
  created_at?: string;
  updated_at?: string;
}

export interface LegacyFeedbackRow {
  user_id: string;
  answer_option?: Nullable<string>;
  other_text?: Nullable<string>;
  remind_me_later_count?: number;
  is_answered?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface OnboardingStepProgress {
  completed: boolean;
  completedAt: Nullable<string>;
}

export interface FeedbackStepProgress extends OnboardingStepProgress {
  answerOption: string;
  otherText: string;
  remindCount: number;
  lastPromptedAt: Nullable<string>;
}

export interface NormalizedOnboardingProgress {
  steps: {
    feedback: FeedbackStepProgress;
    topic: OnboardingStepProgress;
    session: OnboardingStepProgress;
    stats: OnboardingStepProgress;
  };
  remindCount: number;
  completedAt: Nullable<string>;
  isComplete: boolean;
  raw: Nullable<UserOnboardingRow>;
}

const supabase = createBrowserSupabase();
const TABLE_NAME = "user_onboarding";

const isNoRowError = (error: any) => {
  if (!error) return false;
  const code = error.code ?? error.details ?? error.message;
  return typeof code === "string" && code.includes("PGRST116");
};

const safeMaybeSingle = async <T>(promise: Promise<{ data: any; error: any }>): Promise<Nullable<T>> => {
  const { data, error } = await promise;
  if (error) {
    if (isNoRowError(error)) {
      return null;
    }
    throw error;
  }
  return (data ?? null) as Nullable<T>;
};

export const normalizeOnboardingRow = (row: Nullable<UserOnboardingRow>): NormalizedOnboardingProgress => {
  const feedback: FeedbackStepProgress = {
    completed: Boolean(row?.feedback_answered_at),
    completedAt: row?.feedback_answered_at ?? null,
    answerOption: row?.feedback_answer_option ?? "",
    otherText: row?.feedback_other_text ?? "",
    remindCount: row?.feedback_remind_count ?? 0,
    lastPromptedAt: row?.feedback_last_prompted_at ?? null,
  };

  const topic: OnboardingStepProgress = {
    completed: Boolean(row?.first_topic_at),
    completedAt: row?.first_topic_at ?? null,
  };

  const session: OnboardingStepProgress = {
    completed: Boolean(row?.first_session_at),
    completedAt: row?.first_session_at ?? null,
  };

  const stats: OnboardingStepProgress = {
    completed: Boolean(row?.first_stats_view_at),
    completedAt: row?.first_stats_view_at ?? null,
  };

  const allComplete =
    feedback.completed &&
    topic.completed &&
    session.completed &&
    stats.completed;

  return {
    steps: { feedback, topic, session, stats },
    remindCount: feedback.remindCount,
    completedAt: row?.completed_at ?? null,
    isComplete: Boolean(row?.completed_at) || allComplete,
    raw: row ?? null,
  };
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
