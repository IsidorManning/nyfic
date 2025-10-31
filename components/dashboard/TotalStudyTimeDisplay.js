"use client"
import React, { useState, useEffect, useMemo } from 'react';
import UnderlineLink from '@/components/UnderlineLink';
import CustomTooltip from '../CustomTooltip';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

/**
 * @typedef {Object} TotalStudyFeatureVisibility
 * @property {boolean} [currentSessionLink]
 */

/**
 * @typedef {Object} TotalStudyTimeDisplayProps
 * @property {number} totalSeconds
 * @property {number} [todaySeconds]
 * @property {number} currentSessionTime
 * @property {boolean} isRunning
 * @property {(seconds: number) => string} formatTime
 * @property {boolean} isBreak
 * @property {number} totalSessions
 * @property {number} [initialCommunityTotal]
 * @property {boolean} [disableCommunityFetch]
 * @property {TotalStudyFeatureVisibility | null} [featureVisibility]
 */

const DEFAULT_FEATURE_VISIBILITY = {
  currentSessionLink: true,
};

/** @type {import('react').FC<TotalStudyTimeDisplayProps>} */
const TotalStudyTimeDisplay = ({
  totalSeconds,
  todaySeconds = 0,
  currentSessionTime,
  isRunning,
  formatTime,
  isBreak,
  totalSessions,
  initialCommunityTotal = 0,
  disableCommunityFetch = false,
  featureVisibility = null,
}) => {
  const [elapsedTime, setElapsedTime] = useState(0);
  const [communityTotal, setCommunityTotal] = useState(() => initialCommunityTotal);

  const resolvedFeatures = useMemo(() => ({
    ...DEFAULT_FEATURE_VISIBILITY,
    ...(featureVisibility ?? {}),
  }), [featureVisibility]);

  useEffect(() => {
    setCommunityTotal(initialCommunityTotal);
  }, [initialCommunityTotal]);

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
    if (disableCommunityFetch) return;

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
  }, [disableCommunityFetch]);

  const formatDurationDetailed = (seconds) => {
    const numericSeconds = Number(seconds);
    const total = Math.max(0, Number.isFinite(numericSeconds) ? Math.floor(numericSeconds) : 0);

    if (total === 0) return '0s';

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const secs = total % 60;

    const parts = [];

    if (hours > 0) {
      parts.push(`${hours.toLocaleString()}h`);
    }

    if (hours > 0 || minutes > 0) {
      const minuteValue = hours > 0 ? minutes.toString().padStart(2, '0') : minutes.toString();
      parts.push(`${minuteValue}m`);
    }

    const shouldPadSeconds = hours > 0 || minutes > 0;
    const secondValue = shouldPadSeconds ? secs.toString().padStart(2, '0') : secs.toString();
    parts.push(`${secondValue}s`);

    return parts.join(' ');
  };

  const formatDurationCompact = (seconds) => formatDurationDetailed(seconds);

  const formatCommunityHours = (seconds) => {
    const total = Math.max(0, Math.floor(seconds));
    const hours = total / 3600;

    if (hours < 1) {
      const minutes = Math.floor((total % 3600) / 60);
      if (minutes > 0) return `${minutes}m`;
      return total > 0 ? `${total}s` : '0m';
    }

    return `${Math.floor(hours).toLocaleString()}h`;
  };

  const formatHeadlineDuration = (seconds) => formatDurationDetailed(seconds);

  const StatItem = ({ label, value, tooltip }) => (
    <div className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3">
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-400 flex items-center gap-1">{label}</span>
        {tooltip ? <CustomTooltip content={tooltip} icon iconSize={16} /> : null}
      </div>
      <p className="mt-2 text-lg sm:text-xl font-semibold text-white">{value}</p>
    </div>
  );

  // Personal totals already include any active-session ticking from the parent.
  // Avoid double-counting by not re-adding local elapsed seconds here.
  const totalTimeWithElapsed = totalSeconds;
  const todayTimeWithElapsed = todaySeconds;
  // For community time, we locally tick while the user's session runs.
  const communityTimeWithElapsed = communityTotal + elapsedTime;

  return (
    <div className="bg-black border border-theme mb-6 rounded-lg px-4 py-3 sm:px-5 sm:py-4">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 text-white/50">
              <span className="text-sm text-gray-400 flex items-center gap-1">Total Study Time</span>
              <CustomTooltip
                content="Total time you've studied across all sessions, including the current one if it's running."
                icon
                iconSize={14}
              />
            </div>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-3xl font-semibold text-pink sm:text-[34px]">
                {formatHeadlineDuration(totalTimeWithElapsed)}
              </span>
              <span className="text-lg font-medium text-white sm:text-xl">of being curious</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 sm:items-end">
            <StatItem
              label="Today"
              value={formatDurationCompact(todayTimeWithElapsed)}
              tooltip="Time you've studied today, including the current session if it's running."
            />
            <StatItem
              label="Sessions completed"
              value={totalSessions.toLocaleString()}
              tooltip="Number of study sessions you've recorded so far."
            />
            <StatItem
              label="Community Time"
              value={formatCommunityHours(communityTimeWithElapsed)}
              tooltip="Combined study time from everyone currently using Nyfic."
            />
          </div>
        </div>
        {isRunning && resolvedFeatures.currentSessionLink && (
          <UnderlineLink
            href="/sessions"
            className="self-start text-sm font-medium text-white transition-colors duration-200 hover:text-pink sm:self-end sm:text-base"
          >
            {isBreak ? 'Break' : 'Current session'}:{' '}
            <span className="font-semibold text-pink">{formatTime(currentSessionTime)}</span>
          </UnderlineLink>
        )}
      </div>
    </div>
  );
};

export default TotalStudyTimeDisplay; 
