"use client"
import React, { useState, useEffect } from 'react';
import UnderlineLink from '@/components/UnderlineLink';
import ResponsiveText from '@/components/ResponsiveText';
import InfoTooltip from '../InfoTooltip';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

const TotalStudyTimeDisplay = ({ totalSeconds, currentSessionTime, isRunning, formatTime, isBreak, totalSessions }) => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [communityTotal, setCommunityTotal] = useState(0);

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

  useEffect(() => {
    const fetchCommunityTime = async () => {
      try {
        const { data, error } = await supabase.rpc('get_authenticated_community_time')
        if (error) throw error;

        // Assuming data is an array of objects with total_study_time and total_users
        const communityTotal = data[0]?.total_study_time || 0;

        if (error) throw error;
        setCommunityTotal(communityTotal || 0);
      } catch (error) {
        console.error('Error fetching community study time:', error);
      }
    };
    fetchCommunityTime();
  }, []);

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
  const communityTimeWithElapsed = communityTotal + elapsedTime;

  return (
    <div className="bg-black rounded-lg p-4 sm:p-6 border border-theme mb-8">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div className="flex flex-col">
          <ResponsiveText variant="h4" className="text-white flex items-center gap-2">
            <span className="text-pink font-semibold">{formatStudyTimeReadable(totalTimeWithElapsed)}</span> of being curious
            <InfoTooltip>
              Total time you&apos;ve studied across all sessions, including the current one if running.
            </InfoTooltip>
          </ResponsiveText>

          <div className="mt-2 pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <ResponsiveText variant="h6" className="text-white/80 flex items-center gap-1">
              <span className="text-pink font-semibold">{totalSessions}</span> {totalSessions === 1 ? 'session' : 'sessions'} completed
              <InfoTooltip>Number of study sessions you&apos;ve recorded so far.</InfoTooltip>
            </ResponsiveText>
            <ResponsiveText variant="caption" className="text-white/60 sm:text-right mt-1 sm:mt-0">
              Together we&apos;ve studied {formatStudyTimeReadable(communityTimeWithElapsed)}!
            </ResponsiveText>
          </div>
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