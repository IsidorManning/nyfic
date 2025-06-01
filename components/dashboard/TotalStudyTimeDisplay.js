"use client"
import React, { useState, useEffect } from 'react';
import UnderlineLink from '@/components/animations/UnderlineLink';
import ResponsiveText from '@/components/ResponsiveText';

const TotalStudyTimeDisplay = ({ totalSeconds, currentSessionTime, isRunning, formatTime, isBreak, totalSessions }) => {
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    if (!isRunning || isBreak) {
      setElapsedTime(0);
      return;
    }

    const interval = setInterval(() => {
      setElapsedTime(prev => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning, isBreak]);

  const formatStudyTimeReadable = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    const timeParts = []; // [hours, minutes, seconds]
    if (hours > 0) timeParts.push(`${hours} hour${hours === 1 ? '' : 's'}`);
    if (minutes > 0) timeParts.push(`${minutes} minute${minutes === 1 ? '' : 's'}`);
    if (secs > 0) timeParts.push(`${secs} second${secs === 1 ? '' : 's'}`);

    if (timeParts.length === 0) return "0 seconds";

    if (timeParts.length === 1) return timeParts[0];
    if (timeParts.length === 2) return `${timeParts[0]} and ${timeParts[1]}`;
    return `${timeParts[0]}, ${timeParts[1]}, and ${timeParts[2]}`;
  };

  const totalTimeWithElapsed = totalSeconds + elapsedTime;

  return (
    <div className="bg-black rounded-lg p-4 sm:p-6 border border-theme mb-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex flex-col">
          <ResponsiveText variant="h4" className="text-white">
            <span className="text-pink font-semibold">{formatStudyTimeReadable(totalTimeWithElapsed)}</span> of being curious
          </ResponsiveText>

          <ResponsiveText variant="h6" className="text-white/80 mt-2 pt-2">
            <span className="text-pink font-semibold">{totalSessions}</span> {totalSessions === 1 ? 'session' : 'sessions'} completed
          </ResponsiveText>
        </div>
        {isRunning && (
          <UnderlineLink href="/sessions" className="text-white hover:text-pink transition-colors duration-200">
            <ResponsiveText variant="h6">
              {isBreak ? 'Break' : 'Current session'}: <span className="text-pink font-semibold">{formatTime(currentSessionTime)}</span>
            </ResponsiveText>
          </UnderlineLink>
        )}
      </div>
    </div>
  );
};

export default TotalStudyTimeDisplay; 