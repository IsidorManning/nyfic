"use client";
import React from 'react';
import { IconFlame, IconChartBar } from "@tabler/icons-react";
import AnalysisLink from '@/components/UnderlineLink';
import StudyStats from './StudyStats';
import CalendarHeatMap from './CalendarHeatMap';
import ActivityCalendar from './ActivityCalendar';

const StreakDisplay = ({ currentStreak, longestStreak, studyData, userId, currentDate, onPrevMonth, onNextMonth }) => {
  return (
    <div className="bg-black rounded-lg p-4 sm:p-6 border border-theme mb-8">
      <div className="flex items-center gap-8">
        <div className="relative w-[100px] sm:w-[150px] h-[100px] sm:h-[150px] flex items-center justify-center">
          <div className="absolute inset-0 flex items-center justify-center">
            <IconFlame className="w-full h-full text-orange-500 animate-pulse" />
          </div>
          <div className="relative z-10 text-2xl sm:text-3xl font-bold text-white">
            {currentStreak}
          </div>
        </div>
        <div className="flex flex-col">
          <div className="text-white text-lg">Current Streak</div>
          <div className="text-white/60 text-sm">Best: {longestStreak} days</div>
          <div className="text-white/60 text-sm mt-1">
            {currentStreak > 0 ? "Stay Curious 🔥" : "Start your streak today!"}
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
      <div className="w-full flex lg:flex-row flex-col items-center justify-between mt-4">
        {userId && (
          <StudyStats
            userId={userId}
            currentDate={currentDate}
          />
        )}
        <ActivityCalendar
          studyData={studyData}
          currentDate={currentDate}
          onPrevMonth={onPrevMonth}
          onNextMonth={onNextMonth}
        />
      </div>
    </div>
  );
};

export default StreakDisplay;