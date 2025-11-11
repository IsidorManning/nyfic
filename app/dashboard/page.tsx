"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import clsx from "clsx";
import {
  IconCalendar,
  IconChartHistogram,
  IconWriting,
} from "@tabler/icons-react";
import { useSessionEngine } from "@/lib/timer/context/SessionEngineProvider";
import TotalStudyTimeDisplay from "@/components/dashboard/TotalStudyTimeDisplay";
import StudyPlots from "@/components/dashboard/StudyPlots";
import ProductivityInsights from "@/components/dashboard/ProductivityInsightsWidget";
import TopMetrics from "@/components/dashboard/TopMetrics";
import StudyStreak from "@/components/dashboard/StudyStreak";
import StudyStats from "@/components/dashboard/StudyStats";
import StudyCalendar from "@/components/dashboard/StudyCalendar";
import Notification from "@/components/Notification";
import NewsWidget from "@/components/dashboard/NewsWidget";
import UserBadges from "@/components/dashboard/UserBadges";
import DiscordInviteButton from "@/components/DiscordInviteButton";
import UserOnboardingFeedbackModal, {
  type FeedbackFormData,
  type FeedbackValue,
} from "@/components/dashboard/UserOnboardingFeedbackModal";
import OnboardingJourneyOverlay from "@/components/dashboard/OnboardingJourneyOverlay";
import OnboardingPlaceholderCard from "@/components/dashboard/OnboardingPlaceholderCard";
import OnboardingGate from "@/components/dashboard/OnboardingGate";
import { PRESET_MENTOR_PROMPTS } from "@/lib/utils/mentorPrompts";
import { useOpenMentorWithPrompt } from "@/lib/useOpenMentorWithPrompt";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import useDashboardData from "@/lib/hooks/dashboard/useDashboardData";
import useOnboardingProgress from "@/lib/hooks/dashboard/useOnboardingProgress";
import QuickStartCard, { type QuickStartSuggestion } from "@/components/dashboard/QuickStartCard";

const supabase = createBrowserSupabase();

const nyficNewsItems = [
  {
    title: "New: Session History, Editing, and Streak Freeze",
    description: "Review sessions, fix mistakes, and protect your streak.",
    href: "/blog/development",
  },
];

const Dashboard: React.FC = () => {
  const router = useRouter();
  const {
    user,
    totalStudyTime,
    totalSessions,
    totalTopics,
    studyData,
    currentStreak,
    longestStreak,
    streakHistory,
    freezeSummary,
    plan,
    todayStudyTime,
  } = useDashboardData();

  const {
    state: engineState,
    formatTime,
    elapsedStudySeconds,
    isCountingStudySeconds,
  } = useSessionEngine();

  const {
    loading: onboardingLoading,
    progress,
    completeStep,
    markReminder,
    markPrompted,
  } = useOnboardingProgress(user ?? null);

  const dashboardRef = useRef<HTMLDivElement | null>(null);
  const statsSectionRef = useRef<HTMLDivElement | null>(null);
  const hasPromptedFeedbackRef = useRef<boolean>(false);

  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [isFeedbackModalOpen, setFeedbackModalOpen] = useState<boolean>(false);
  const [feedbackError, setFeedbackError] = useState<string>("");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState<boolean>(false);

  const username = (user?.user_metadata?.username as string | undefined) ?? "there";
  const showDiscordInvite = plan === "pro";

  const time = engineState.remaining;
  const isRunning = engineState.running;
  const isBreak = engineState.phase === "short_break" || engineState.phase === "long_break";
  const activeSessionStudyTime = isCountingStudySeconds ? elapsedStudySeconds : 0;
  const totalSecondsWithSession = totalStudyTime + activeSessionStudyTime;
  const todaySecondsWithSession = todayStudyTime + activeSessionStudyTime;

  const initialFeedbackAnswer = (progress.steps.feedback.answerOption ?? "") as FeedbackValue | "";
  const initialFeedbackOther = progress.steps.feedback.otherText ?? "";
  const remindCount = progress.steps.feedback.remindCount;

  useEffect(() => {
    if (!user || onboardingLoading) return;
    if (progress.steps.feedback.completed) {
      setFeedbackModalOpen(false);
      return;
    }
    if (!hasPromptedFeedbackRef.current) {
      setFeedbackModalOpen(true);
      hasPromptedFeedbackRef.current = true;
      void markPrompted();
    }
  }, [user, onboardingLoading, progress.steps.feedback.completed, markPrompted]);

  useEffect(() => {
    if (!user || onboardingLoading) return;
    if (!progress.steps.topic.completed && totalTopics > 0) {
      void completeStep("topic", { completedAt: new Date().toISOString() });
    }
  }, [user, onboardingLoading, totalTopics, progress.steps.topic.completed, completeStep]);

  useEffect(() => {
    if (!user || onboardingLoading) return;
    if (!progress.steps.session.completed && totalSessions > 0) {
      void completeStep("session", { completedAt: new Date().toISOString() });
    }
  }, [user, onboardingLoading, totalSessions, progress.steps.session.completed, completeStep]);

  useEffect(() => {
    if (!user || onboardingLoading) return;
    if (!progress.steps.stats.completed && studyData.length > 0) {
      void completeStep("stats", { completedAt: new Date().toISOString() });
    }
  }, [user, onboardingLoading, studyData.length, progress.steps.stats.completed, completeStep]);

  const handleGoToTopics = useCallback(() => {
    router.push("/topics?from=onboarding");
  }, [router]);

  const handleGoToSessions = useCallback(() => {
    router.push("/sessions?from=onboarding&duration=25");
  }, [router]);

  const handleGoToStats = useCallback(() => {
    const target = statsSectionRef.current;
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      router.push("/dashboard#study-stats");
    }
    void completeStep("stats", { completedAt: new Date().toISOString() });
  }, [router, completeStep]);

  const handleLaunchFeedback = useCallback(() => {
    setFeedbackModalOpen(true);
    if (!progress.steps.feedback.completed) {
      void markPrompted();
    }
  }, [progress.steps.feedback.completed, markPrompted]);

  const handleFeedbackSubmit = useCallback(
    async (formData: FeedbackFormData) => {
      if (!user) return;
      setIsSubmittingFeedback(true);
      setFeedbackError("");

      const sanitizedOther = formData.otherText.trim();

      try {
        await supabase
          .from("user_feedback")
          .upsert(
            {
              user_id: user.id,
              answer_option: formData.answerOption,
              other_text: sanitizedOther || null,
              is_answered: true,
              remind_me_later_count: remindCount,
            },
            { onConflict: "user_id" },
          );

        await completeStep("feedback", {
          answerOption: formData.answerOption,
          otherText: sanitizedOther,
          remindCount,
          promptedAt: progress.steps.feedback.lastPromptedAt ?? new Date().toISOString(),
        });

        setFeedbackModalOpen(false);
      } catch (error) {
        console.error("Error saving onboarding feedback:", error);
        setFeedbackError("We could not save your response. Please try again.");
      } finally {
        setIsSubmittingFeedback(false);
      }
    },
    [user, completeStep, remindCount, progress.steps.feedback.lastPromptedAt],
  );

  const handleFeedbackRemindLater = useCallback(async () => {
    if (!user) return;
    setIsSubmittingFeedback(true);
    setFeedbackError("");

    try {
      const nextCount = remindCount + 1;
      await supabase
        .from("user_feedback")
        .upsert(
          {
            user_id: user.id,
            answer_option: progress.steps.feedback.answerOption || null,
            other_text: progress.steps.feedback.otherText || null,
            is_answered: false,
            remind_me_later_count: nextCount,
          },
          { onConflict: "user_id" },
        );

      await markReminder();
      setFeedbackModalOpen(false);
    } catch (error) {
      console.error("Error updating onboarding reminder preference:", error);
      setFeedbackError("We could not update your preference. Please try again.");
    } finally {
      setIsSubmittingFeedback(false);
    }
  }, [user, remindCount, progress.steps.feedback.answerOption, progress.steps.feedback.otherText, markReminder]);

  const openMentorWithPrompt = useOpenMentorWithPrompt();

  const [quickSuggestion, setQuickSuggestion] = useState<QuickStartSuggestion | null>(null);
  const [isQuickSuggestionLoading, setQuickSuggestionLoading] = useState<boolean>(false);

  const refreshQuickSuggestion = useCallback(async () => {
    if (!user) {
      setQuickSuggestion(null);
      return;
    }
    setQuickSuggestionLoading(true);
    try {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const { data: recent, error: recentErr } = await supabase
        .from("study_sessions")
        .select("topic_id, topic_name, total_seconds, start_time")
        .eq("user_id", user.id)
        .gte("start_time", sevenDaysAgo.toISOString());
      if (recentErr) throw recentErr;

      let topId: string | null = null;
      let topName: string | null = null;
      if (recent && recent.length > 0) {
        const byTopic = new Map<string | null, { name: string | null; total: number }>();
        for (const row of recent) {
          const key = (row as any).topic_id ?? null;
          const name = (row as any).topic_name ?? null;
          const total = Math.max(0, Number((row as any).total_seconds) || 0);
          const entry = byTopic.get(key) ?? { name, total: 0 };
          entry.total += total;
          entry.name = entry.name ?? name;
          byTopic.set(key, entry);
        }
        let bestKey: string | null = null;
        let bestTotal = -1;
        for (const [k, v] of byTopic.entries()) {
          if (v.total > bestTotal) {
            bestTotal = v.total;
            bestKey = k;
          }
        }
        topId = bestKey;
        topName = (bestKey != null ? byTopic.get(bestKey)?.name : null) ?? null;
      }

      const { data: last, error: lastErr } = await supabase
        .from("study_sessions")
        .select("topic_id, topic_name, total_seconds, start_time")
        .eq("user_id", user.id)
        .order("start_time", { ascending: false })
        .limit(1)
        .maybeSingle<any>();
      if (lastErr && (lastErr as any).code !== "PGRST116") throw lastErr;

      const resolvedTopicId = topId ?? (last?.topic_id ?? null) ?? null;
      const resolvedTopicName = topName ?? (last?.topic_name ?? null) ?? null;
      const resolvedDurationSec = Math.max(
        300,
        Number(last?.total_seconds ?? 0) || 1800,
      );
      const resolvedDurationMin = Math.max(1, Math.round(resolvedDurationSec / 60));

      if (!resolvedTopicId && !resolvedTopicName && !resolvedDurationSec) {
        setQuickSuggestion(null);
        return;
      }

      const reason = topId
        ? "Based on your last 7 days"
        : resolvedTopicName
          ? "Based on your most recent session"
          : "Fresh start recommendation";

      const suggestion: QuickStartSuggestion = {
        id: `suggestion-${resolvedTopicId ?? "default"}`,
        label: resolvedTopicName ? `Continue ${resolvedTopicName}` : "Recommended focus",
        durationMinutes: resolvedDurationMin,
        topicId: resolvedTopicId,
        topicName: resolvedTopicName,
        reason,
      };
      setQuickSuggestion(suggestion);
    } catch (err) {
      console.error("Failed to compute Quick Start suggestion", err);
      setQuickSuggestion(null);
    } finally {
      setQuickSuggestionLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void refreshQuickSuggestion();
  }, [refreshQuickSuggestion]);

  const shouldShowJourney = useMemo(
    () => !onboardingLoading && !progress.isComplete,
    [onboardingLoading, progress.isComplete],
  );

  const shouldShowFeedbackModal = isFeedbackModalOpen && !progress.steps.feedback.completed;

  const topicUnlocked = progress.steps.topic.completed;
  const sessionUnlocked = progress.steps.session.completed;
  const statsUnlocked = progress.steps.stats.completed;

  const renderQuickStartPlaceholder = () => (
    <OnboardingPlaceholderCard
      title="Quick Start"
      message="Your top topic will appear here once you create one."
      hint="Create your first topic to generate personalized quick-start options."
      icon={<IconWriting size={20} className="text-white/70" />}
    />
  );

  const renderStudyCalendarPlaceholder = () => (
    <OnboardingPlaceholderCard
      title="Study Calendar"
      message="No sessions yet — this will fill up when you start studying."
      hint="Kick off your first focus session to watch the calendar come alive."
      icon={<IconCalendar size={20} className="text-white/70" />}
      accent="emerald"
    />
  );

  const renderAnalyticsPlaceholder = () => (
    <OnboardingPlaceholderCard
      title="Insights"
      message="Finish and view your stats to unlock analytics."
      hint="Check your session summary to reveal charts and deeper insights."
      icon={<IconChartHistogram size={20} className="text-white/70" />}
      accent="blue"
    />
  );

  const contentWrapperClasses = clsx("relative z-10 mb-12");

  return (
    <main className="relative flex min-h-screen flex-col justify-center bg-black p-10 xl:px-40 xl:py-8">
      <UserOnboardingFeedbackModal
        isOpen={shouldShowFeedbackModal}
        onSubmit={handleFeedbackSubmit}
        onRemindLater={handleFeedbackRemindLater}
        isSubmitting={isSubmittingFeedback}
        errorMessage={feedbackError}
        initialAnswer={initialFeedbackAnswer}
        initialOtherText={initialFeedbackOther}
        remindCount={remindCount}
      />

      <div className={contentWrapperClasses}>
        <div className="mb-6 flex flex-col items-center gap-4 md:flex-row md:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-4xl font-bold text-white">
              Welcome back {username}
              {plan && <span className="ml-2 text-sm text-gray-400">({plan})</span>}
            </h1>
            {showDiscordInvite && <DiscordInviteButton size="sm" className="self-start" />}
          </div>
          <UserBadges user={user} className="justify-start md:justify-end" />
        </div>

        <OnboardingJourneyOverlay
          isVisible={shouldShowJourney}
          progress={progress}
          onLaunchFeedback={handleLaunchFeedback}
          onGoToTopics={handleGoToTopics}
          onGoToSessions={handleGoToSessions}
          onGoToStats={handleGoToStats}
        />

        <div ref={dashboardRef} className="mt-10 space-y-8">
          <div className="mt-6">
            <TotalStudyTimeDisplay
              totalSeconds={totalSecondsWithSession}
              todaySeconds={todaySecondsWithSession}
              currentSessionTime={time}
              isRunning={isRunning}
              formatTime={formatTime}
              isBreak={isBreak}
              totalSessions={totalSessions}
            />
          </div>

          <OnboardingGate
            className="mt-4"
            unlocked={topicUnlocked}
            placeholder={renderQuickStartPlaceholder()}
          >
            <QuickStartCard
              suggestion={quickSuggestion}
              loadingSuggestion={isQuickSuggestionLoading}
              onRefreshSuggestion={refreshQuickSuggestion}
            />
          </OnboardingGate>

          <TopMetrics />

          <OnboardingGate unlocked={sessionUnlocked} placeholder={renderStudyCalendarPlaceholder()}>
            <StudyCalendar dailyStudyData={studyData} currentDate={currentDate} setCurrentDate={setCurrentDate} />
          </OnboardingGate>

          <NewsWidget title="Nyfic News" items={nyficNewsItems} className="mb-8" />

          {statsUnlocked && (
            <Notification
              text="View your mentor's daily reflection"
              onClick={() =>
                openMentorWithPrompt(PRESET_MENTOR_PROMPTS.daily_reflection.prompt, {
                  type: "daily",
                  date: currentDate,
                })
              }
              className="mb-4"
            />
          )}

          {user && statsUnlocked && <ProductivityInsights userId={user.id} currentDate={currentDate} />}

          {user && (
            <OnboardingGate
              unlocked={totalSessions > 0 || totalTopics > 0}
              placeholder={
                <OnboardingPlaceholderCard
                  title="Study Streak"
                  message="Keep showing up — we'll light up your streaks as sessions roll in."
                  hint="Create a topic or start a session to begin your streak."
                />
              }
            >
              <StudyStreak
                currentStreak={currentStreak}
                longestStreak={longestStreak}
                streakHistory={streakHistory}
                plan={plan}
                freezeSummary={freezeSummary}
              />
            </OnboardingGate>
          )}
        </div>
      </div>

      {user && (
        <OnboardingGate unlocked={statsUnlocked} placeholder={renderAnalyticsPlaceholder()}>
          <div className="space-y-8">
            <StudyPlots currentDate={currentDate} />
            <div ref={statsSectionRef} id="study-stats" className="scroll-mt-24">
              <StudyStats userId={user.id} currentDate={currentDate} />
            </div>

            <Notification
              text="View your mentor's weekly reflection"
              onClick={() =>
                openMentorWithPrompt(PRESET_MENTOR_PROMPTS.weekly_report.prompt, {
                  type: "weekly",
                })
              }
              className="mb-4"
            />
          </div>
        </OnboardingGate>
      )}
    </main>
  );
};

export default Dashboard;
