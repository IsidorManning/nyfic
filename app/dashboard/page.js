"use client";
import React, { useState, useRef, useEffect } from 'react';
import { useSessionEngine } from '@/lib/timer/context/SessionEngineProvider';
import TotalStudyTimeDisplay from '@/components/dashboard/TotalStudyTimeDisplay';
import StudyPlots from '@/components/dashboard/StudyPlots';
import { GeneralCard } from '@/components/GeneralCard';
import ProductivityInsights from '@/components/dashboard/ProductivityInsightsWidget';
import TopMetrics from '@/components/dashboard/TopMetrics';
import StudyStreak from '@/components/dashboard/StudyStreak';
import StudyStats from '@/components/dashboard/StudyStats';
import StudyCalendar from '@/components/dashboard/StudyCalendar';
import Notification from '@/components/Notification';
import NewsWidget from '@/components/dashboard/NewsWidget';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { toPng } from 'html-to-image';
import { CustomButton } from '@/components/ui';
import { IconDownload } from '@tabler/icons-react';
import CustomTooltip from '@/components/CustomTooltip';
import OnboardingEmptyState from '@/components/dashboard/OnboardingEmptyState';
import UserOnboardingFeedbackModal from '@/components/dashboard/UserOnboardingFeedbackModal';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import useDashboardData from '@/lib/hooks/dashboard/useDashboardData';
import { dashboardCards } from './dashboardCards';
import UserBadges from '@/components/dashboard/UserBadges';
import DiscordInviteButton from '@/components/DiscordInviteButton';

const supabase = createBrowserSupabase();

const nyficNewsItems = [
  {
    title: 'A tiny 1.1.1 update is live!',
    description: 'Some improvements.',
    href: '/blog/development',
  },
  {
    title: 'New Blog Post: Upcoming Features to 1.2',
    description: 'The workflows and features coming to Nyfic 1.2 ',
    href: '/blog/development',
  },
];

export default function Dashboard() {
  const {
    user,
    totalStudyTime,
    totalSessions,
    totalTopics,
    studyData,
    currentStreak,
    longestStreak,
    streakHistory,
    plan,
    todayStudyTime,
  } = useDashboardData();
  const [currentDate, setCurrentDate] = useState(new Date());
  const dashboardRef = useRef(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(false);
  const [feedbackRecord, setFeedbackRecord] = useState(null);
  const [feedbackError, setFeedbackError] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadFeedbackPreference = async () => {
      if (!user) {
        if (isMounted) {
          setShowFeedbackModal(false);
          setFeedbackRecord(null);
          setIsFeedbackLoading(false);
        }
        return;
      }

      if (isMounted) {
        setIsFeedbackLoading(true);
        setFeedbackError('');
      }

      try {
        const { data, error } = await supabase
          .from('user_feedback')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (!isMounted) return;

        if (error) {
          console.error('Error fetching user feedback status:', error);
          setShowFeedbackModal(false);
        } else {
          setFeedbackRecord(data);
          setShowFeedbackModal(!data || !data.is_answered);
        }
      } catch (err) {
        if (!isMounted) return;
        console.error('Unexpected error fetching user feedback status:', err);
        setShowFeedbackModal(false);
      } finally {
        if (isMounted) {
          setIsFeedbackLoading(false);
        }
      }
    };

    loadFeedbackPreference();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleFeedbackSubmit = async ({ answerOption, otherText }) => {
    if (!user) return;

    setIsSubmittingFeedback(true);
    setFeedbackError('');

    const sanitizedOtherText = otherText?.trim() || '';
    const payload = {
      user_id: user.id,
      answer_option: answerOption,
      other_text: sanitizedOtherText ? sanitizedOtherText : null,
      is_answered: true,
      remind_me_later_count: feedbackRecord?.remind_me_later_count ?? 0,
    };

    if (feedbackRecord?.id) {
      payload.id = feedbackRecord.id;
    }

    try {
      const { data, error } = await supabase
        .from('user_feedback')
        .upsert(payload, { onConflict: 'user_id' })
        .select();

      if (error) {
        throw error;
      }

      const savedRecord = data?.[0] ?? { ...(feedbackRecord || {}), ...payload };
      setFeedbackRecord(savedRecord);
      setShowFeedbackModal(false);
    } catch (err) {
      console.error('Error saving user feedback response:', err);
      setFeedbackError('We could not save your response. Please try again.');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleRemindLater = async () => {
    if (!user) return;

    setIsSubmittingFeedback(true);
    setFeedbackError('');

    const newCount = (feedbackRecord?.remind_me_later_count ?? 0) + 1;
    const payload = {
      user_id: user.id,
      answer_option: feedbackRecord?.answer_option ?? null,
      other_text: feedbackRecord?.other_text ?? null,
      is_answered: false,
      remind_me_later_count: newCount,
    };

    if (feedbackRecord?.id) {
      payload.id = feedbackRecord.id;
    }

    try {
      const { data, error } = await supabase
        .from('user_feedback')
        .upsert(payload, { onConflict: 'user_id' })
        .select();

      if (error) {
        throw error;
      }

      const savedRecord = data?.[0] ?? { ...(feedbackRecord || {}), ...payload };
      setFeedbackRecord(savedRecord);
      setShowFeedbackModal(false);
    } catch (err) {
      console.error('Error updating feedback reminder preference:', err);
      setFeedbackError('We could not update your preference. Please try again.');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const username = user?.user_metadata?.username || 'there';

  const handleDownload = async () => {
    if (!dashboardRef.current) return;
    try {
      const dataUrl = await toPng(dashboardRef.current, {
        filter: (node) => node.id !== 'download-progress-btn'
      });
      const link = document.createElement('a');
      link.download = 'study-progress.png';
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Error generating image:', err);
    }
  };
  const openMentorWithPrompt = useOpenMentorWithPrompt();

  const { state: engineState, formatTime, elapsedStudySeconds } = useSessionEngine();
  const time = engineState.remaining;
  const isRunning = engineState.running;
  const isBreak = engineState.phase === 'short_break' || engineState.phase === 'long_break';

  const activeSessionStudyTime = isRunning && !isBreak ? elapsedStudySeconds : 0;
  const totalSecondsWithSession = totalStudyTime + activeSessionStudyTime;
  const todaySecondsWithSession = todayStudyTime + activeSessionStudyTime;

  const showDiscordInvite = plan === 'pro' && process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;

  return (
    <main className="bg-black min-h-screen flex justify-center flex-col p-10 xl:px-40 xl:py-8">
      <UserOnboardingFeedbackModal
        isOpen={Boolean(user) && !isFeedbackLoading && showFeedbackModal}
        onSubmit={handleFeedbackSubmit}
        onRemindLater={handleRemindLater}
        isSubmitting={isSubmittingFeedback}
        errorMessage={feedbackError}
        initialAnswer={feedbackRecord?.answer_option ?? ''}
        initialOtherText={feedbackRecord?.other_text ?? ''}
        remindCount={feedbackRecord?.remind_me_later_count ?? 0}
      />
      {/* Overview section */}
      <div className="mb-12">
        {/* Welcome section */}
        <div className="mb-4 flex flex-col gap-4 md:flex-row items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="text-4xl font-bold text-white">
              Welcome back {username}
              {plan && (
                <span className="ml-2 text-sm text-gray-400">({plan})</span>
              )}
            </h1>
            {showDiscordInvite && (
              <DiscordInviteButton
                size="sm"
                className="self-start"
              />
            )}
            {/* Disabled for now because I dont have a good way to implement it properly
            <CustomTooltip content="Share your progress!" placement="top">
              <CustomButton
                id="download-progress-btn"
                onClick={handleDownload}
                className="!border-none text-white"
              >
                <IconDownload className="mr-2" />
              </CustomButton>
            </CustomTooltip>
            */}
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

          <StudyCalendar
            dailyStudyData={studyData}
            currentDate={currentDate}
            setCurrentDate={setCurrentDate}
          />

          <NewsWidget
            title="Nyfic News"
            items={nyficNewsItems}
            className="mb-8"
          />

          <Notification
            text="View your mentor's daily reflection"
            onClick={() =>
              openMentorWithPrompt(
                PRESET_MENTOR_PROMPTS.daily_reflection.prompt,
                { type: 'daily', date: currentDate }
              )
            }
            className='mb-4'
          />

          {user && (
            <ProductivityInsights userId={user.id} currentDate={currentDate} />
          )}


          {user && (
            totalSessions > 0 || totalTopics > 0 ? (
              <>
                <StudyStreak
                  currentStreak={currentStreak}
                  longestStreak={longestStreak}
                  streakHistory={streakHistory}
                />

              </>
            ) : (
              <OnboardingEmptyState />
            )
          )}
        </div>
      </div>

      {user && (
        <>
          <StudyPlots
            currentDate={currentDate}
          />
          <StudyStats
            userId={user.id}
            currentDate={currentDate}
          />

          <Notification
            text="View your mentor's weekly reflection"
            onClick={() =>
              openMentorWithPrompt(
                PRESET_MENTOR_PROMPTS.weekly_report.prompt,
                { type: 'weekly' }
              )
            }
            className='mb-4'
          />
        </>
      )}

      {/* Grid Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {dashboardCards.map((card, index) => (
          <GeneralCard key={index} {...card} />
        ))}
      </div>
    </main>
  );
}