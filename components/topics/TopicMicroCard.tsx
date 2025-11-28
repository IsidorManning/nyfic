"use client";

import { MouseEvent, useState, ReactNode, memo } from 'react';
import Box from '@mui/material/Box';
import { IconPlayerPlay, IconEdit, IconTrash } from '@tabler/icons-react';

import { CustomBox, CustomButton, CustomStack, CustomTypography } from '@/components/ui';
import CustomTooltip from '@/components/CustomTooltip';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import type { TopicMetrics } from '@/lib/hooks/topics/useTopicMetrics';
import { formatHoursMinutes } from '@/lib/utils/time';

const statusColorMap: Record<string, string> = {
  not_started: '#4B5563',
  in_progress: '#3B82F6',
  reviewing: '#8B5CF6',
  mastered: '#10B981',
  completed: '#10B981',
};

const ACCENT_COLORS: Record<string, string> = {
  pink: '#F2BDC6',
  blue: '#93C5FD',
  mint: '#6EE7B7',
  yellow: '#FCD34D',
  violet: '#C4B5FD',
  amber: '#FBBF24',
};

const resolveAccentColor = (value: unknown, fallback = '#CEABB1') => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return fallback;
  }
  return ACCENT_COLORS[value] ?? value;
};

const WEEKLY_SOFT_TARGET = 5 * 3600;
const formatSeconds = (seconds = 0) => formatHoursMinutes(seconds / 3600);

export type TopicMicroCardProps = {
  topic: TopicRecord;
  metrics?: TopicMetrics | undefined;
  onSelect: (topic: TopicRecord) => void;
  onStartSession: (topic: TopicRecord) => void;
  onEdit: (topic: TopicRecord) => void;
  onDelete: (topic: TopicRecord) => void;
};

const TopicMicroCard = ({ topic, metrics, onSelect, onStartSession, onEdit, onDelete }: TopicMicroCardProps) => {
  const [hovered, setHovered] = useState(false);
  const topicName = topic.name ? String(topic.name) : 'Untitled topic';
  const topicField = topic.field ? String(topic.field) : 'General';
  const emoji = topic.emoji ? String(topic.emoji) : '📘';
  const accentColor = resolveAccentColor(topic.accent_color);

  const totalLabel = formatSeconds(metrics?.totalSeconds ?? 0);
  const lastLabel = getRelativeTimeLabel(metrics?.lastSessionAt ?? null);
  const sessionsCount = metrics?.sessionCount ?? 0;

  const goalProgress = metrics?.goalProgress;
  const progressPercent = (() => {
    if (goalProgress !== null && goalProgress !== undefined) {
      return Math.min(Math.max(goalProgress, 0), 1);
    }
    const week = metrics?.weekSeconds ?? 0;
    return Math.min(Math.max(week / WEEKLY_SOFT_TARGET, 0), 1);
  })();

  const statusKey = String(topic.status ?? 'not_started');

  const handleCardClick = () => onSelect(topic);
  const stopPropagation = (event: MouseEvent) => event.stopPropagation();

  const infoStrip = `Total ${totalLabel} • Last ${lastLabel} • Sessions ${sessionsCount}`;

  return (
    <CustomBox
      bordered
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={handleCardClick}
      sx={{
        p: 2,
        borderRadius: 2,
        position: 'relative',
        cursor: 'pointer',
        overflow: 'hidden',
        borderColor: hovered ? 'rgba(206, 171, 177, 0.7)' : 'rgba(206, 171, 177, 0.25)',
        transition: 'border-color 0.2s ease, background-color 0.2s ease',
        backgroundColor: hovered ? 'rgba(255,255,255,0.02)' : 'transparent',
      }}
    >
      <CustomStack spacing={1.2}>
        <CustomStack direction="row" spacing={1} alignItems="flex-start" justifyContent="space-between">
          <CustomStack direction="row" spacing={1} alignItems="center" sx={{ minWidth: 0 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 20,
                backgroundColor: 'rgba(255,255,255,0.04)',
              }}
            >
              {emoji}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
                <span className="truncate">{topicName}</span>
              </CustomTypography>
            </Box>
          </CustomStack>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ActionIcon
              label="Start session"
              color="#34D399"
              hovered={hovered}
              onClick={(event) => {
                stopPropagation(event);
                onStartSession(topic);
              }}
            >
              <IconPlayerPlay size={16} />
            </ActionIcon>
            <ActionIcon
              label="Edit topic"
              color="rgba(255,255,255,0.95)"
              hovered={hovered}
              onClick={(event) => {
                stopPropagation(event);
                onEdit(topic);
              }}
            >
              <IconEdit size={16} />
            </ActionIcon>
            <ActionIcon
              label="Delete topic"
              color="#F87171"
              hovered={hovered}
              onClick={(event) => {
                stopPropagation(event);
                onDelete(topic);
              }}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Box>
        </CustomStack>

        <CustomStack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <CustomTypography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {infoStrip}
          </CustomTypography>
          <Box
            component="span"
            sx={{
              px: 1,
              py: 0.15,
              borderRadius: 999,
              fontSize: 11,
              textTransform: 'capitalize',
              backgroundColor: 'rgba(255,255,255,0.04)',
              border: `1px solid ${statusColorMap[statusKey] ?? '#4B5563'}`,
              color: statusColorMap[statusKey] ?? '#fff',
            }}
          >
            {statusKey.replace('_', ' ')}
          </Box>
        </CustomStack>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CustomTypography variant="caption" sx={{ color: 'text.secondary', flexShrink: 0 }}>
            {topicField}
          </CustomTypography>
          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ flexGrow: 1, height: 4, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' }}>
              <Box sx={{ height: '100%', width: `${progressPercent * 100}%`, backgroundColor: accentColor }} />
            </Box>
            <CustomTypography variant="caption" sx={{ fontWeight: 600 }}>
              {Math.round(progressPercent * 100)}%
            </CustomTypography>
          </Box>
        </Box>
      </CustomStack>
    </CustomBox>
  );
};

const ActionIcon = ({
  label,
  color,
  hovered,
  onClick,
  children,
}: {
  label: string;
  color: string;
  hovered: boolean;
  onClick: (event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
}) => (
  <CustomTooltip content={label} placement="top">
    <CustomButton
      variant="outlined"
      aria-label={label}
      onClick={onClick}
      sx={{
        minWidth: 32,
        width: 32,
        height: 32,
        borderRadius: 1,
        p: 0,
        color,
        borderColor: `${color}55`,
        opacity: 0.4,
        backdropFilter: 'blur(6px)',
        bgcolor: 'transparent',
        transition: 'opacity 0.2s ease, background-color 0.2s ease',
        '&:hover': {
          opacity: 1,
          backgroundColor: `${color}22`,
          borderColor: color,
        },
        ...(hovered
          ? {
            opacity: 0.7,
          }
          : {}),
      }}
    >
      {children}
    </CustomButton>
  </CustomTooltip>
);

const getRelativeTimeLabel = (input: string | null) => {
  if (!input) return 'Never';
  const timestamp = new Date(input).getTime();
  if (Number.isNaN(timestamp)) return 'Never';
  const diffMs = Date.now() - timestamp;
  if (diffMs < 0) return 'Just now';
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
};

export default memo(TopicMicroCard);
