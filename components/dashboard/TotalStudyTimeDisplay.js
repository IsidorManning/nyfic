"use client"
import React, { useState, useEffect } from 'react';
import UnderlineLink from '@/components/animations/UnderlineLink';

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
    <div className="bg-black rounded-lg p-6 border border-theme mb-8">
      <div className="flex justify-between items-center">
        <div className="flex flex-col">
          <p className="text-2xl text-white">
            <span className="text-pink font-semibold">{formatStudyTimeReadable(totalTimeWithElapsed)}</span> of being curious
          </p>

          <p className="text-lg text-white/80 mt-1">
            <span className="text-pink font-semibold">{totalSessions}</span> {totalSessions === 1 ? 'session' : 'sessions'} completed
          </p>
        </div>
        {isRunning && (
          <UnderlineLink href="/sessions" className="text-xl text-white hover:text-pink transition-colors duration-200">
            {isBreak ? 'Break' : 'Current session'}: <span className="text-pink font-semibold">{formatTime(currentSessionTime)}</span>
          </UnderlineLink>
        )}
      </div>
    </div>
  );
};

export default TotalStudyTimeDisplay; 