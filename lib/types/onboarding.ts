export type Nullable<T> = T | null;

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
  customization_experience?: Record<string, { seen?: boolean; seen_at?: string | null }> | null;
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

export const normalizeOnboardingRow = (
  row: Nullable<UserOnboardingRow>,
): NormalizedOnboardingProgress => {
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
