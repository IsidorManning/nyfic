"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSessionEngine } from "@/lib/timer/context/SessionEngineProvider";
import TotalStudyTimeDisplay from "@/components/dashboard/TotalStudyTimeDisplay";
import StudyPlots from "@/components/dashboard/StudyPlots";
import { GeneralCard } from "@/components/GeneralCard";
import ProductivityInsights from "@/components/dashboard/ProductivityInsightsWidget";
import TopMetrics from "@/components/dashboard/TopMetrics";
import StudyStreak from "@/components/dashboard/StudyStreak";
import StudyStats from "@/components/dashboard/StudyStats";
import StudyCalendar from "@/components/dashboard/StudyCalendar";
import Notification from "@/components/Notification";
import NewsWidget from "@/components/dashboard/NewsWidget";
import OnboardingEmptyState from "@/components/dashboard/OnboardingEmptyState";
import UserBadges from "@/components/dashboard/UserBadges";
import DiscordInviteButton from "@/components/DiscordInviteButton";
import UserOnboardingFeedbackModal, {
  type FeedbackFormData,
  type FeedbackValue,
} from "@/components/dashboard/UserOnboardingFeedbackModal";
import OnboardingChecklistOverlay from "@/components/dashboard/OnboardingChecklistOverlay";
import { PRESET_MENTOR_PROMPTS } from "@/lib/utils/mentorPrompts";
import { useOpenMentorWithPrompt } from "@/lib/useOpenMentorWithPrompt";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import useDashboardData from "@/lib/hooks/dashboard/useDashboardData";
import useOnboardingProgress from "@/lib/hooks/dashboard/useOnboardingProgress";
import { dashboardCards } from "./dashboardCards";

const supabase = createBrowserSupabase();

const nyficNewsItems = [
  {
    title: "New: Session History, Editing, and Streak Freeze",
    description: "Review sessions, fix mistakes, and protect your streak.",
    href: "/blog/development",
  },
];

const CHECKLIST_STORAGE_KEY = "nyfic.dashboard.checklistDismissed";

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
  const [isChecklistDismissed, setChecklistDismissed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(CHECKLIST_STORAGE_KEY) === "1";
  });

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
    if (typeof window === "undefined") return;
    if (isChecklistDismissed) {
      window.localStorage.setItem(CHECKLIST_STORAGE_KEY, "1");
    } else {
      window.localStorage.removeItem(CHECKLIST_STORAGE_KEY);
    }
  }, [isChecklistDismissed]);

  useEffect(() => {
    if (progress.isComplete) {
      setChecklistDismissed(true);
    }
  }, [progress.isComplete]);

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

  const handleChecklistDismiss = useCallback(() => {
    setChecklistDismissed(true);
  }, []);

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
        setChecklistDismissed(false);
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

  const shouldShowChecklist = useMemo(
    () => !onboardingLoading && !progress.isComplete && !isChecklistDismissed,
    [onboardingLoading, progress.isComplete, isChecklistDismissed],
  );

  const shouldShowFeedbackModal = isFeedbackModalOpen && !progress.steps.feedback.completed;

  return (
    <main className="bg-black min-h-screen flex flex-col justify-center p-10 xl:px-40 xl:py-8">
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

      <OnboardingChecklistOverlay
        isVisible={shouldShowChecklist}
        progress={progress}
        onDismiss={handleChecklistDismiss}
        onLaunchFeedback={handleLaunchFeedback}
        onGoToTopics={handleGoToTopics}
        onGoToSessions={handleGoToSessions}
        onGoToStats={handleGoToStats}
      />

      <div className="mb-12">
        <div className="mb-4 flex flex-col items-center gap-4 md:flex-row md:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-4xl font-bold text-white">
              Welcome back {username}
              {plan && <span className="ml-2 text-sm text-gray-400">({plan})</span>}
            </h1>
            {showDiscordInvite && <DiscordInviteButton size="sm" className="self-start" />}
            {/* Download/share actions temporarily disabled until we polish the flow */}
          </div>
          <UserBadges user={user} className="justify-start md:justify-end" />
        </div>

        <div ref={dashboardRef}>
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

          <TopMetrics />

          <StudyCalendar dailyStudyData={studyData} currentDate={currentDate} setCurrentDate={setCurrentDate} />

          <NewsWidget title="Nyfic News" items={nyficNewsItems} className="mb-8" />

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

          {user && <ProductivityInsights userId={user.id} currentDate={currentDate} />}

          {user &&
            (totalSessions > 0 || totalTopics > 0 ? (
              <StudyStreak
                currentStreak={currentStreak}
                longestStreak={longestStreak}
                streakHistory={streakHistory}
                plan={plan}
                freezeSummary={freezeSummary}
              />
            ) : (
              <OnboardingEmptyState />
            ))}
        </div>
      </div>

      {user && (
        <>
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
        </>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {dashboardCards.map((card, index) => (
          <GeneralCard key={index} {...card} />
        ))}
      </div>
    </main>
  );
};

export default Dashboard;
