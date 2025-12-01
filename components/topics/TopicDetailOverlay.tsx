"use client";
import Box from '@mui/material/Box';

import { CustomBox, CustomGrid, CustomStack, CustomTypography, StartActionButton, EditActionButton, DeleteActionButton } from '@/components/ui';
import OverlayPage from '@/components/ui/OverlayPage';
import TopicResources from './TopicResources';
import MentorPrompt from '@/components/ai/MentorPrompt';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import type { TopicMetrics } from '@/lib/hooks/topics/useTopicMetrics';
import { formatHoursMinutes, formatDate } from '@/lib/utils/time';

const ACCENT_COLORS: Record<string, string> = {
  pink: '#F2BDC6',
  blue: '#93C5FD',
  mint: '#6EE7B7',
  yellow: '#FCD34D',
  violet: '#C4B5FD',
  amber: '#FBBF24',
};

const DEFAULT_WEEKLY_TARGET_MINUTES = 300;

const resolveAccentColor = (value: unknown, fallback = '#CEABB1') => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return fallback;
  }
  return ACCENT_COLORS[value] ?? value;
};

const parseWeeklyTargetMinutes = (value: unknown): number => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

export type TopicDetailOverlayProps = {
  open: boolean;
  topic: TopicRecord | null;
  metrics?: TopicMetrics | undefined;
  onClose: () => void;
  onStartSession: (topic: TopicRecord) => void;
  onEdit: (topic: TopicRecord) => void;
  onDelete: (topic: TopicRecord) => void;
};

const formatSeconds = (seconds = 0) => formatHoursMinutes(seconds / 3600);

const TopicDetailOverlay = ({ open, topic, metrics, onClose, onStartSession, onEdit, onDelete }: TopicDetailOverlayProps) => {
  const topicName = topic?.name ? String(topic.name) : 'Untitled topic';
  const topicField = topic?.field ? String(topic.field) : 'General';
  const emoji = topic?.emoji ? String(topic.emoji) : '📘';
  const accentColor = resolveAccentColor(topic?.accent_color);
  const tags = Array.isArray(topic?.tags) ? topic.tags : [];

  const knowledgeLevelValue =
    typeof topic?.knowledge_level === 'number'
      ? topic.knowledge_level
      : typeof topic?.knowledge_level === 'string'
        ? Number(topic.knowledge_level)
        : NaN;
  const knowledgeLevel = Number.isFinite(knowledgeLevelValue) ? knowledgeLevelValue : undefined;

  const notes = typeof topic?.notes === 'string' ? topic.notes : '';
  const resources = Array.isArray(topic?.resources) ? topic.resources : [];
  const weeklyTargetMinutes = parseWeeklyTargetMinutes(topic?.weekly_target_minutes);
  const hasExplicitGoal = weeklyTargetMinutes > 0;
  const weekSeconds = metrics?.weekSeconds ?? 0;
  const weekMinutes = Math.max(Math.round(weekSeconds / 60), 0);
  const totalSeconds = metrics?.totalSeconds ?? 0;
  const monthSeconds = metrics?.monthSeconds ?? 0;
  const effectiveTargetMinutes = hasExplicitGoal ? weeklyTargetMinutes : DEFAULT_WEEKLY_TARGET_MINUTES;
  const goalProgressRatio =
    effectiveTargetMinutes > 0 ? Math.min(Math.max(weekMinutes / effectiveTargetMinutes, 0), 1) : 0;
  const goalProgressPercent = Math.round(goalProgressRatio * 100);
  const minutesRemaining = Math.max(effectiveTargetMinutes - weekMinutes, 0);
  const goalSubtitle = hasExplicitGoal
    ? `${weekMinutes}/${weeklyTargetMinutes} min logged this week`
    : `${weekMinutes} min logged · Aim for ${DEFAULT_WEEKLY_TARGET_MINUTES} min/week`;
  const recommendation = hasExplicitGoal
    ? minutesRemaining > 0
      ? `Need ${minutesRemaining} more minute${minutesRemaining === 1 ? '' : 's'} to hit your goal.`
      : 'Goal met—consider a review session or stretch goal.'
    : 'Set a weekly goal to focus your momentum.';
  const avgSessionSeconds =
    metrics && metrics.sessionCount > 0 ? totalSeconds / metrics.sessionCount : 0;
  const insightCards = [
    {
      label: 'Sessions this week',
      value: metrics?.weekSessionCount ?? 0,
      helper: `${formatSeconds(weekSeconds)} logged`,
    },
    {
      label: 'Avg session length',
      value: formatSeconds(avgSessionSeconds),
      helper: `${metrics?.sessionCount ?? 0} lifetime sessions`,
    },
    {
      label: 'Total study time',
      value: formatSeconds(totalSeconds),
      helper: `${formatSeconds(monthSeconds)} this month`,
    },
    {
      label: 'Current streak',
      value: `${metrics?.streakDays ?? 0} days`,
      helper: metrics?.lastSessionAt ? `Last: ${formatDate(metrics.lastSessionAt)}` : 'No sessions yet',
    },
  ];
  const activityHighlights = [
    {
      label: 'Last session',
      primary: metrics?.lastSessionAt ? formatDate(metrics.lastSessionAt) : 'Never',
      secondary:
        metrics?.lastSessionAt && (metrics?.weekSessionCount ?? 0) === 0
          ? 'Log time this week to keep momentum.'
          : `Streak ${metrics?.streakDays ?? 0} day${(metrics?.streakDays ?? 0) === 1 ? '' : 's'}`,
    },
    {
      label: 'This week',
      primary: `${metrics?.weekSessionCount ?? 0} session${(metrics?.weekSessionCount ?? 0) === 1 ? '' : 's'}`,
      secondary: `${formatSeconds(weekSeconds)} logged`,
    },
    {
      label: 'This month',
      primary: `${metrics?.monthSessionCount ?? 0} session${(metrics?.monthSessionCount ?? 0) === 1 ? '' : 's'}`,
      secondary: `${formatSeconds(monthSeconds)} logged`,
    },
  ];

  if (!topic) return null;

  return (
    <OverlayPage
      isOpen={open}
      onClose={onClose}
      title={(
        <CustomStack spacing={0.5}>
          <CustomStack direction="row" spacing={1} alignItems="center">
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: '50%',
                backgroundColor: 'rgba(255,255,255,0.06)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
              }}
            >
              {emoji}
            </Box>
            <Box>
              <Box sx={{ display: "flex", gap: 1 }}>
                <CustomTypography variant="h5" sx={{ fontWeight: 600 }}>
                  {topicName}
                </CustomTypography>
                <Box
                  sx={{
                    px: 1.5,
                    py: 0.5,
                    borderRadius: 999,
                    fontSize: 12,
                    textTransform: 'capitalize',
                    border: `1px solid ${accentColor}`,
                    color: accentColor,
                  }}
                >
                  {(topic.status ?? 'not_started').toString().replace('_', ' ')}
                </Box>
              </Box>
              <CustomTypography variant="body2" sx={{ color: 'text.secondary' }}>
                {topicField}
              </CustomTypography>
            </Box>
          </CustomStack>
        </CustomStack>
      )}
      headerActions={(
        <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
          <StartActionButton
            tooltip={false}
            onClick={() => onStartSession(topic)}
          />
          <EditActionButton
            tooltip={false}
            onClick={() => onEdit(topic)}
          />
          <DeleteActionButton
            tooltip={false}
            onClick={() => onDelete(topic)}
          />
        </Box>
      )}
      maxWidthClassName="max-w-3xl"
    >
      <CustomStack spacing={3}>
        <CustomBox bordered sx={{ p: 3, borderRadius: 3 }}>
          <CustomStack spacing={2}>
            <CustomStack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              alignItems={{ xs: 'flex-start', sm: 'center' }}
              justifyContent="space-between"
            >
              <CustomStack spacing={0.5}>
                <CustomTypography variant="subtitle2" sx={{ color: 'text.secondary', textTransform: 'uppercase' }}>
                  Weekly focus
                </CustomTypography>
                {knowledgeLevel ? (
                  <CustomTypography variant="body2" sx={{ color: 'text.secondary' }}>
                    Knowledge level {knowledgeLevel.toFixed(1)}/10
                  </CustomTypography>
                ) : null}
              </CustomStack>
              <CustomTypography variant="caption" sx={{ color: 'text.secondary' }}>
                {hasExplicitGoal ? 'Goal progress' : 'Recommended target'}
              </CustomTypography>
            </CustomStack>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ flexGrow: 1, height: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                <Box
                  sx={{
                    height: '100%',
                    width: `${goalProgressPercent}%`,
                    backgroundColor: accentColor,
                    borderRadius: 999,
                    transition: 'width 0.3s ease',
                  }}
                />
              </Box>
              <CustomTypography variant="body2" sx={{ fontWeight: 600 }}>
                {hasExplicitGoal ? `${goalProgressPercent}%` : `${weekMinutes} min`}
              </CustomTypography>
            </Box>
            <CustomStack spacing={0.5}>
              <CustomTypography variant="body2" sx={{ fontWeight: 500 }}>
                {goalSubtitle}
              </CustomTypography>
              <CustomTypography variant="body2" sx={{ color: 'text.secondary' }}>
                {recommendation}
              </CustomTypography>
            </CustomStack>
          </CustomStack>
        </CustomBox>

        <CustomGrid container spacing={2}>
          {insightCards.map(({ label, value, helper }) => (
            <CustomGrid item xs={12} sm={6} key={label}>
              <CustomBox bordered sx={{ p: 2.5, borderRadius: 2 }}>
                <CustomTypography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase' }}>
                  {label}
                </CustomTypography>
                <CustomTypography variant="h6" sx={{ fontWeight: 600, mt: 0.5 }}>
                  {value}
                </CustomTypography>
                <CustomTypography variant="caption" sx={{ color: 'text.secondary' }}>
                  {helper}
                </CustomTypography>
              </CustomBox>
            </CustomGrid>
          ))}
        </CustomGrid>

        <CustomBox bordered sx={{ p: 3, borderRadius: 3 }}>
          <CustomTypography variant="subtitle2" sx={{ mb: 2 }}>
            Recent activity
          </CustomTypography>
          <CustomStack spacing={1.5}>
            {activityHighlights.map(({ label, primary, secondary }) => (
              <Box key={label}>
                <CustomTypography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase' }}>
                  {label}
                </CustomTypography>
                <CustomTypography variant="body1" sx={{ fontWeight: 600 }}>
                  {primary}
                </CustomTypography>
                <CustomTypography variant="caption" sx={{ color: 'text.secondary' }}>
                  {secondary}
                </CustomTypography>
              </Box>
            ))}
          </CustomStack>
        </CustomBox>

        {tags.length ? (
          <CustomBox bordered sx={{ p: 3, borderRadius: 3 }}>
            <CustomTypography variant="subtitle2" sx={{ mb: 1 }}>
              Tags
            </CustomTypography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {tags.map((tag) => (
                <Box
                  key={tag}
                  sx={{
                    px: 1.5,
                    py: 0.5,
                    borderRadius: 999,
                    backgroundColor: 'rgba(255,255,255,0.06)',
                    fontSize: 12,
                  }}
                >
                  {tag}
                </Box>
              ))}
            </Box>
          </CustomBox>
        ) : null}

        {notes ? (
          <CustomBox bordered sx={{ p: 3, borderRadius: 3 }}>
            <CustomTypography variant="subtitle2">Notes</CustomTypography>
            <CustomTypography variant="body2" sx={{ color: 'text.secondary', mt: 1 }}>
              {notes}
            </CustomTypography>
          </CustomBox>
        ) : null}

        {resources.length ? (
          <CustomBox bordered sx={{ p: 3, borderRadius: 3 }}>
            <TopicResources resources={resources} onDelete={() => { }} />
          </CustomBox>
        ) : null}

        <MentorPrompt
          text="Discuss this topic with mentor"
          mentorPromptKey="discuss_topic"
          mentorContext={{ topicId: topic.id, topicName }}
        />
      </CustomStack>
    </OverlayPage>
  );
};

export default TopicDetailOverlay;
