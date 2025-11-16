"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  IconCalendar,
  IconChartHistogram,
  IconWriting,
} from "@tabler/icons-react";
import { useSessionEngine } from "@/lib/timer/context/SessionEngineProvider";
import MomentumDisplay from "@/components/dashboard/MomentumDisplay";
import HabitsCard from "@/components/dashboard/ProductivityInsightsWidget";
import TopMetrics from "@/components/dashboard/TopMetrics";
import StudyStreak from "@/components/dashboard/StudyStreak";
import StudyCalendar from "@/components/dashboard/StudyCalendar";
import Notification from "@/components/Notification";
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
import { CustomBox, CustomContainer, CustomStack, CustomTypography } from "@/components/ui";
import WhatsNewPill from "@/components/dashboard/WhatsNewPill";
import CustomizationPanel from "@/components/customization/CustomizationPanel";
import { useCustomizationSurface } from "@/lib/CustomizationModeContext";
import DashboardCustomizationGuide from "@/components/dashboard/DashboardCustomizationGuide";

const supabase = createBrowserSupabase();

const nyficNewsItems = [
  {
    title: "New: Session History, Editing, and Streak Freeze",
    description: "Review sessions, fix mistakes, and protect your streak.",
    href: "/blog/development",
    date: "May 2024",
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

  const dashboardSurface = useMemo(
    () => ({
      id: "dashboard",
      title: "Dashboard customization",
      surfaceLabel: "Dashboard",
      description: "Layout, drag handles, and live preview stay in sync.",
    }),
    [],
  );
  useCustomizationSurface(dashboardSurface);

  return (
    <>
      <main className="relative min-h-screen bg-black pt-6 pb-10">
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

      <CustomContainer maxWidth="xl">
        <CustomStack spacing={6} className="relative z-10">
          <CustomStack
            spacing={4}
            direction={{ xs: "column", lg: "row" }}
            alignItems={{ xs: "flex-start", lg: "center" }}
            justifyContent="space-between"
            sx={{ flexWrap: { xs: "wrap", lg: "nowrap" }, rowGap: 3 }}
          >
            <CustomStack
              spacing={2}
              direction={{ xs: "column", sm: "row" }}
              alignItems={{ xs: "flex-start", sm: "center" }}
              flexWrap="wrap"
            >
              <CustomStack direction="row" spacing={1} alignItems="baseline" flexWrap="wrap">
                <CustomTypography variant="h3" responsive sx={{ fontWeight: 700 }}>
                  Welcome back {username}
                </CustomTypography>
                {plan && (
                  <CustomTypography variant="subtitle2" color="text.secondary">
                    ({plan})
                  </CustomTypography>
                )}
              </CustomStack>
              {showDiscordInvite && <DiscordInviteButton size="sm" className="self-start" />}
            </CustomStack>
            <CustomStack
              spacing={{ xs: 2, md: 3 }}
              direction={{ xs: "column", md: "row" }}
              alignItems={{ xs: "flex-start", md: "center" }}
              justifyContent="flex-end"
              className="w-full lg:w-auto"
            >
              <WhatsNewPill items={nyficNewsItems} className="w-full md:w-auto lg:min-w-[280px]" />
              <UserBadges user={user} className="w-full md:w-auto justify-start md:justify-end" />
            </CustomStack>
          </CustomStack>

          <OnboardingJourneyOverlay
            isVisible={shouldShowJourney}
            progress={progress}
            onLaunchFeedback={handleLaunchFeedback}
            onGoToTopics={handleGoToTopics}
            onGoToSessions={handleGoToSessions}
            onGoToStats={handleGoToStats}
          />

          <CustomStack ref={dashboardRef} spacing={6}>
            <MomentumDisplay
              totalSeconds={totalSecondsWithSession}
              todaySeconds={todaySecondsWithSession}
              currentSessionTime={time}
              isRunning={isRunning}
              formatTime={formatTime}
              isBreak={isBreak}
              totalSessions={totalSessions}
              currentStreak={currentStreak}
            />

            <CustomStack
              direction={{ xs: "column", lg: "row" }}
              spacing={{ xs: 2, md: 3 }}
              alignItems="stretch"
            >
              <CustomStack
                spacing={0}
                sx={{ flex: { lg: 0.6 }, width: "100%" }}
              >
                <div style={{ display: "flex", flex: 1 }}>
                  <OnboardingGate
                    className="w-full"
                    unlocked={topicUnlocked}
                    placeholder={renderQuickStartPlaceholder()}
                    contentStyle={{ display: "flex", flexDirection: "column", flex: 1, height: "100%" }}
                  >
                    <QuickStartCard
                      suggestion={quickSuggestion}
                      loadingSuggestion={isQuickSuggestionLoading}
                      onRefreshSuggestion={refreshQuickSuggestion}
                    />
                  </OnboardingGate>
                </div>
              </CustomStack>
              <CustomStack
                spacing={2}
                sx={{ flex: { lg: 0.4 }, width: "100%" }}
              >
                <div className="h-full">
                  <TopMetrics variant="compact" />
                </div>
              </CustomStack>
            </CustomStack>

            <OnboardingGate
              unlocked={sessionUnlocked}
              placeholder={renderStudyCalendarPlaceholder()}
              className="h-full"
            >
              <CustomBox
                bordered
                sx={{
                  p: { xs: 2.5, sm: 3 },
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <StudyCalendar
                  dailyStudyData={studyData}
                  currentDate={currentDate}
                  setCurrentDate={setCurrentDate}
                />
              </CustomBox>
            </OnboardingGate>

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

            {statsUnlocked ? (
              <Notification
                text="View your mentor's daily reflection"
                onClick={() =>
                  openMentorWithPrompt(PRESET_MENTOR_PROMPTS.daily_reflection.prompt, {
                    type: "daily",
                    date: currentDate,
                  })
                }
                className="mb-0"
              />
            ) : null}

            {user && statsUnlocked ? (
              <div ref={statsSectionRef} id="study-stats" className="scroll-mt-24">
                <HabitsCard userId={user.id} currentDate={currentDate} />
              </div>
            ) : null}
          </CustomStack>
        </CustomStack>

        {user && (
          <OnboardingGate unlocked={statsUnlocked} placeholder={renderAnalyticsPlaceholder()}>
            <CustomStack spacing={6}>
              <Notification
                text="View your mentor's weekly reflection"
                onClick={() =>
                  openMentorWithPrompt(PRESET_MENTOR_PROMPTS.weekly_report.prompt, {
                    type: "weekly",
                  })
                }
                className="mb-4"
              />
            </CustomStack>
          </OnboardingGate>
        )}
      </CustomContainer>
    </main>
      <CustomizationPanel surfaceId="dashboard" title="Workspace controls">
        <DashboardCustomizationGuide />
      </CustomizationPanel>
    </>
  );
};

export default Dashboard;
