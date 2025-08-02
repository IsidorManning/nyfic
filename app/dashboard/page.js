"use client"
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import UnderlineLink from '@/components/animations/UnderlineLink';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import { useTimerContext } from '@/lib/TimerContext';
import TotalStudyTimeDisplay from '@/components/dashboard/TotalStudyTimeDisplay';
import StudyPlots from '@/components/dashboard/StudyPlots';
import { fetchStreakData } from '@/lib/utils/analyticsUtils';
import StreakDisplay from '@/components/dashboard/StreakDisplay';
import { getUserPlan } from '@/lib/utils/subscriptionUtils';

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

export default function Dashboard() {
  const { user } = useAuth();
  const [totalStudyTime, setTotalStudyTime] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [studyData, setStudyData] = useState([]);
  const [totalSessions, setTotalSessions] = useState(0);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [plan, setPlan] = useState('');

  const handlePrevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const username = user?.user_metadata?.username || 'there';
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

        // Fetch streak data directly from study sessions
        const streakData = await fetchStreakData(user.id);
        setCurrentStreak(streakData?.currentStreak || 0);
        setLongestStreak(streakData?.longestStreak || 0);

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
        </div>

        {/* Total study time with current session */}
        <TotalStudyTimeDisplay
          totalSeconds={totalStudyTime + (isRunning ? currentSessionTotalTime : 0)}
          currentSessionTime={time}
          isRunning={isRunning}
          formatTime={formatTime}
          isBreak={isBreak}
          totalSessions={totalSessions}
        />

        {/* Streak display */}
        {user && (
          <StreakDisplay
            currentStreak={currentStreak}
            longestStreak={longestStreak}
            studyData={studyData}
            userId={user.id}
            currentDate={currentDate}
            onPrevMonth={handlePrevMonth}
            onNextMonth={handleNextMonth}
          />
        )}


        {/* Study plots section */}
        <StudyPlots
          studyData={studyData}
          currentDate={currentDate}
        />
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