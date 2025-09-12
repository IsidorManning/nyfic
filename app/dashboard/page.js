"use client";
import React, { useState, useEffect, useRef } from 'react';
import UnderlineLink from '@/components/animations/UnderlineLink';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { useTimerContext } from '@/lib/TimerContext';
import TotalStudyTimeDisplay from '@/components/dashboard/TotalStudyTimeDisplay';
import StudyPlots from '@/components/dashboard/StudyPlots';
import { fetchStreakData } from '@/lib/utils/fetching/streakFetchers';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';
import { GeneralCard } from '@/components/GeneralCard';
import ProductivityInsights from '@/components/dashboard/ProductivityInsightsWidget';
import TopMetrics from '@/components/dashboard/TopMetrics';
import StudyStreak from '@/components/dashboard/StudyStreak';
import StudyStats from '@/components/dashboard/StudyStats';
import StudyCalendar from '@/components/dashboard/StudyCalendar';
import PushNotification from '@/components/PushNotification';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { toPng } from 'html-to-image';
import { CustomButton } from '@/components/ui';
import { IconDownload } from '@tabler/icons-react';
import CustomTooltip from '@/components/CustomTooltip';
import OnboardingEmptyState from '@/components/dashboard/OnboardingEmptyState';

export default function Dashboard() {
  const { user } = useAuth();
  const [totalStudyTime, setTotalStudyTime] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [streakHistory, setStreakHistory] = useState([]);
  const [studyData, setStudyData] = useState([]);
  const [totalSessions, setTotalSessions] = useState(0);
  const [totalTopics, setTotalTopics] = useState(0);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [plan, setPlan] = useState('');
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

  useEffect(() => {
    const fetchPlan = async () => {
      if (!user) return;
      const p = await getUserPlan(user.id);
      setPlan(p);
    };
    fetchPlan();
  }, [user]);
  const {
    time,
    isRunning,
    totalStudyTime: currentSessionTotalTime,
    formatTime,
    isBreak
  } = useTimerContext();

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user) return;

      try {
        // Fetch total study time
        const { data: sessions, error: sessionsError } = await supabase
          .from('study_sessions')
          .select('total_seconds, start_time')
          .eq('user_id', user.id);

        if (sessionsError) throw sessionsError;

        // Get the total number of seconds studied for all sessions
        const total = sessions.reduce(
          (sum, session) =>
            session.start_time ? sum + (session.total_seconds || 0) : sum,
          0
        );
        setTotalStudyTime(total);
        setTotalSessions(sessions.length);

        // Process study data by date
        const studyDataByDate = sessions.reduce((acc, session) => {
          const date = new Date(session.start_time).toISOString().split('T')[0];
          if (!acc[date]) {
            acc[date] = { date, total_seconds: 0 };
          }
          acc[date].total_seconds += session.total_seconds;
          return acc;
        }, {});

        // Convert to array and sort by date
        const processedStudyData = Object.values(studyDataByDate).sort((a, b) =>
          new Date(a.date) - new Date(b.date)
        );

        setStudyData(processedStudyData);

        // Fetch topic count
        const { data: topics, error: topicsError } = await supabase
          .from('topics')
          .select('id')
          .eq('user_id', user.id);
        if (topicsError) throw topicsError;
        setTotalTopics(topics.length);

        // Fetch streak data directly from study sessions
        const streakData = await fetchStreakData(user.id);
        setCurrentStreak(streakData?.currentStreak || 0);
        setLongestStreak(streakData?.longestStreak || 0);
        setStreakHistory(streakData?.streakHistory || []);

      } catch (error) {
        console.error('Error fetching user data:', error);
      }
    };

    fetchUserData();
  }, [user]);

  const dashboardCards = [
    {
      title: "Study Sessions",
      description: "Track and manage your study sessions. View your progress and maintain consistency.",
      href: "/sessions",
      icon: "⏱️",
    },
    {
      title: "Topics",
      description: "Track your knowledge mastery across different subjects. Rate your understanding and monitor your learning progress.",
      href: "/topics",
      icon: "🧠",
    },
    {
      title: "Materials",
      description: "Upload your study materials, create flashcard sets or generate them on the fly!",
      href: "/materials",
      icon: "📁",
    },
    {
      title: "Goals",
      description: "Set and track your learning goals. Stay motivated and achieve your targets.",
      href: "/goals",
      icon: "🎯",
    },
    {
      title: "Analytics",
      description: "View detailed insights about your study patterns and progress over time.",
      href: "/analytics",
      icon: "🔍",
    },
  ];

  return (
    <main className="bg-black min-h-screen flex justify-center flex-col p-10 xl:px-40 xl:py-8">
      {/* Overview section */}
      <div className="mb-12">
        {/* Welcome section */}
        <div className="flex justify-left items-center mb-4">
          <h1 className="text-4xl font-bold text-white mr-8">
            Welcome back <UnderlineLink href="/settings" className="text-pink inline">{username}</UnderlineLink>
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

        <div ref={dashboardRef}>

          <TopMetrics />
          {user && (
            <ProductivityInsights userId={user.id} currentDate={currentDate} />
          )}

          {/* Total study time with current session */}
          <TotalStudyTimeDisplay
            totalSeconds={totalStudyTime + (isRunning ? currentSessionTotalTime : 0)}
            currentSessionTime={time}
            isRunning={isRunning}
            formatTime={formatTime}
            isBreak={isBreak}
            totalSessions={totalSessions}
          />

          {user && (
            totalSessions > 0 || totalTopics > 0 ? (
              <>
                <StudyStreak
                  currentStreak={currentStreak}
                  longestStreak={longestStreak}
                  streakHistory={streakHistory}
                />
                <StudyCalendar
                  studyData={studyData}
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
            studyData={studyData}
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