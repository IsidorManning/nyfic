"use client"
import React, { useState, useEffect } from 'react';
import { IconFlame, IconChartBar } from "@tabler/icons-react"
import Link from 'next/link';
import UnderlineLink from '@/components/animations/UnderlineLink';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { useTimerContext } from '@/lib/TimerContext';
import TotalStudyTimeDisplay from '@/components/dashboard/TotalStudyTimeDisplay';
import StudyPlots from '@/components/dashboard/StudyPlots';
import AnalysisLink from '@/components/AnalysisLink';
import WeeklyReportCard from '@/components/dashboard/WeeklyReportCard';

const DashboardCard = ({ title, description, href, icon }) => (
  <Link href={href} className="group block">
    <div className="h-full p-6 rounded-lg border border-theme bg-black hover:bg-black transition-all duration-300 transform hover:scale-[1.02]">
      <div className="flex flex-col h-full">
        <div className="mb-4 text-pink-3 text-[50px] group-hover:text-white transition-colors duration-300">
          {icon}
        </div>
        <h3 className="text-xl font-semibold mb-2 text-white group-hover:text-pink">{title}</h3>
        <p className="text-white transition-colors duration-300">{description}</p>
      </div>
    </div>
  </Link>
);

const StreakDisplay = ({ currentStreak, longestStreak, studyDays }) => (
  <div className="flex items-center gap-8 py-2">
    <div className="relative w-[150px] h-[150px] flex items-center justify-center">
      <div className="absolute inset-0 flex items-center justify-center">
        <IconFlame className="w-[150px] h-[150px] text-orange-500 animate-pulse" />
      </div>
      <div className="relative z-10 text-3xl font-bold text-white">
        {currentStreak}
      </div>
    </div>
    <div className="flex flex-col">
      <div className="text-white text-lg">Current Streak</div>
      <div className="text-white/60 text-sm">Best: {longestStreak} days</div>
      <div className="text-white/60 text-sm mt-1">
        {currentStreak > 0 ? "Keep it up! 🔥" : "Start your streak today!"}
      </div>
      <AnalysisLink
        icon={IconChartBar}
        analysisType="Streak"
        href="/analytics/#streak-consistency"
        className="mt-2"
        iconSize={16}
        tooltipText="View detailed streak analytics and patterns"
      />
    </div>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const [totalStudyTime, setTotalStudyTime] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [studyDays, setStudyDays] = useState([]);
  const [studyData, setStudyData] = useState([]);
  const [totalSessions, setTotalSessions] = useState(0);
  const username = user?.user_metadata?.username || 'there';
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
          .select('total_seconds, created_at')
          .eq('user_id', user.id);

        if (sessionsError) throw sessionsError;
        
        // Get the total number of seconds studied for all sessions
        const total = sessions.reduce((sum, session) => sum + (session.total_seconds || 0), 0);
        setTotalStudyTime(total);
        setTotalSessions(sessions.length);

        // Process study data by date
        const studyDataByDate = sessions.reduce((acc, session) => {
          const date = new Date(session.created_at).toISOString().split('T')[0];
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
        setStudyDays(Object.keys(studyDataByDate));

        // Fetch streak data
        const { data: streakData, error: streakError } = await supabase
          .from('user_streaks')
          .select('current_streak, longest_streak')
          .eq('user_id', user.id)
          .maybeSingle();

        if (streakError && streakError.code !== 'PGRST116') throw streakError;

        setCurrentStreak(streakData?.current_streak || 0);
        setLongestStreak(streakData?.longest_streak || 0);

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
      title: "Schedules",
      description: "Plan your week by allocating studytime for your topics",
      href: "/schedules",
      icon: "📅",
    },
    {
      title: "Topics",
      description: "Track your knowledge mastery across different subjects. Rate your understanding and monitor your learning progress.",
      href: "/topics",
      icon: "🧠",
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
    {
      title: "Smart Report (coming soon)",
      description: "AI-powered summaries of your study performance.",
      href: "/",
      icon: "📊",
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
          </h1>


        </div>

        {/* Streak display */}
        <StreakDisplay 
          currentStreak={currentStreak} 
          longestStreak={longestStreak} 
          studyDays={studyDays}
        />

        {/* Total study time with current session */}
        <TotalStudyTimeDisplay 
          totalSeconds={totalStudyTime + (isRunning ? currentSessionTotalTime : 0)}
          currentSessionTime={time}
          isRunning={isRunning}
          formatTime={formatTime}
          isBreak={isBreak}
          totalSessions={totalSessions}
        />

        {/* Study plots section */}
        <StudyPlots studyData={studyData} />
        <WeeklyReportCard />
      </div>

      {/* Grid Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {dashboardCards.map((card, index) => (
          <DashboardCard key={index} {...card} />
        ))}
      </div>
    </main>
  );
}