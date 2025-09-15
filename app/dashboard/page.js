"use client";
import React, { useState, useRef } from 'react';
import { useTimerContext } from '@/lib/TimerContext';
import TotalStudyTimeDisplay from '@/components/dashboard/TotalStudyTimeDisplay';
import StudyPlots from '@/components/dashboard/StudyPlots';
import { GeneralCard } from '@/components/GeneralCard';
import ProductivityInsights from '@/components/dashboard/ProductivityInsightsWidget';
import TopMetrics from '@/components/dashboard/TopMetrics';
import StudyStreak from '@/components/dashboard/StudyStreak';
import StudyStats from '@/components/dashboard/StudyStats';
import StudyCalendar from '@/components/dashboard/StudyCalendar';
import PushNotification from '@/components/PushNotification';
import NewsWidget from '@/components/dashboard/NewsWidget';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { toPng } from 'html-to-image';
import { CustomButton } from '@/components/ui';
import { IconDownload } from '@tabler/icons-react';
import CustomTooltip from '@/components/CustomTooltip';
import OnboardingEmptyState from '@/components/dashboard/OnboardingEmptyState';
import useDashboardData from '@/lib/hooks/dashboard/useDashboardData';
import { dashboardCards } from './dashboardCards';

const nyficNewsItems = [
  {
    title: 'New Blog Post: Upcoming Features to 1.2',
    description: 'The workflows and features coming to Nyfic 1.2 ',
    href: '/blog/1.2-sneakpeak',
  },
  {
    title: 'New Tutorial Page',
    description: 'Watch videos on how to use Nyfic, tips & tricks! First video on automated Notion flashcards posted today.',
    href: '/tutorials/notion-flashcards',
  }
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
  } = useDashboardData();
  const [currentDate, setCurrentDate] = useState(new Date());
  const dashboardRef = useRef(null);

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

  const {
    time,
    isRunning,
    totalStudyTime: currentSessionTotalTime,
    formatTime,
    isBreak
  } = useTimerContext();

  return (
    <main className="bg-black min-h-screen flex justify-center flex-col p-10 xl:px-40 xl:py-8">
      {/* Overview section */}
      <div className="mb-12">
        {/* Welcome section */}
        <div className="flex justify-left items-center mb-4">
          <h1 className="text-4xl font-bold text-white mr-8">
            Welcome back {username}
            {plan && (
              <span className="text-sm text-gray-400 ml-2">({plan})</span>
            )}
          </h1>
          <CustomTooltip title="Share your progress!" placement="top">
            <CustomButton
              id="download-progress-btn"
              onClick={handleDownload}
              className="!border-none text-white"
            >
              <IconDownload className="mr-2" />
            </CustomButton>
          </CustomTooltip>
        </div>

        <div ref={dashboardRef}>
          <div className="mt-6">
            <TotalStudyTimeDisplay
              totalSeconds={totalStudyTime + (isRunning ? currentSessionTotalTime : 0)}
              currentSessionTime={time}
              isRunning={isRunning}
              formatTime={formatTime}
              isBreak={isBreak}
              totalSessions={totalSessions}
            />
          </div>

          <TopMetrics />
          {user && (
            <ProductivityInsights userId={user.id} currentDate={currentDate} />
          )}

          <NewsWidget
            title="Nyfic News"
            items={nyficNewsItems}
            className="mb-8"
          />

          <div className="flex flex-col gap-4 mb-8">
            <PushNotification
              text="View your mentor's daily reflection"
              onClick={() =>
                openMentorWithPrompt(
                  PRESET_MENTOR_PROMPTS.daily_reflection.prompt,
                  { type: 'daily', date: currentDate }
                )
              }
            />
            <PushNotification
              text="View your mentor's weekly reflection"
              onClick={() =>
                openMentorWithPrompt(
                  PRESET_MENTOR_PROMPTS.weekly_report.prompt,
                  { type: 'weekly' }
                )
              }
            />
          </div>

          {user && (
            totalSessions > 0 || totalTopics > 0 ? (
              <>
                <StudyStreak
                  currentStreak={currentStreak}
                  longestStreak={longestStreak}
                  streakHistory={streakHistory}
                />
                <StudyCalendar
                  dailyStudyData={studyData}
                  currentDate={currentDate}
                  setCurrentDate={setCurrentDate}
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