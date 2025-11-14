"use client";

import { ReactNode, useMemo } from 'react';
import Box from '@mui/material/Box';

import { CustomBox, CustomButton, CustomGrid, CustomStack, CustomTypography } from '@/components/ui';
import OverlayPage from '@/components/ui/OverlayPage';
import TopicResources from './TopicResources';
import MentorPrompt from '@/components/ai/MentorPrompt';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import type { TopicMetrics } from '@/lib/hooks/topics/useTopicMetrics';
import { formatHoursMinutes, formatDate } from '@/lib/utils/time';
import { IconPlayerPlay, IconEdit, IconTrash } from '@tabler/icons-react';

const ACCENT_COLORS: Record<string, string> = {
  pink: '#F2BDC6',
  blue: '#93C5FD',
  mint: '#6EE7B7',
  yellow: '#FCD34D',
  violet: '#C4B5FD',
  amber: '#FBBF24',
};

export type TopicDetailOverlayProps = {
  open: boolean;
  topic: TopicRecord | null;
  metrics?: TopicMetrics;
  onClose: () => void;
  onStartSession: (topic: TopicRecord) => void;
  onEdit: (topic: TopicRecord) => void;
  onDelete: (topic: TopicRecord) => void;
};

const formatSeconds = (seconds = 0) => formatHoursMinutes(seconds / 3600);

const TopicDetailOverlay = ({ open, topic, metrics, onClose, onStartSession, onEdit, onDelete }: TopicDetailOverlayProps) => {
  if (!topic) return null;

  const topicName = topic.name ? String(topic.name) : 'Untitled topic';
  const topicField = topic.field ? String(topic.field) : 'General';
  const emoji = topic.emoji ? String(topic.emoji) : '📘';
  const accentColor =
    (topic.accent_color && (ACCENT_COLORS[topic.accent_color] ?? topic.accent_color)) || '#CEABB1';
  const tags = Array.isArray(topic.tags) ? topic.tags : [];

  const knowledgeLevel = topic.knowledge_level ? Number(topic.knowledge_level) : undefined;

  const kpis = [
    { label: 'Total hours', value: formatSeconds(metrics?.totalSeconds ?? 0) },
    { label: 'This week', value: formatSeconds(metrics?.weekSeconds ?? 0) },
    { label: 'This month', value: formatSeconds(metrics?.monthSeconds ?? 0) },
    { label: 'Sessions', value: metrics?.sessionCount ?? 0 },
    { label: 'Streak', value: `${metrics?.streakDays ?? 0} days` },
    { label: 'Last studied', value: metrics?.lastSessionAt ? formatDate(metrics.lastSessionAt) : 'Never' },
  ];

  const notes = typeof topic.notes === 'string' ? topic.notes : '';
  const resources = Array.isArray(topic.resources) ? topic.resources : [];

  const momentumPercent = useMemo(() => {
    const week = metrics?.weekSeconds ?? 0;
    const targetSeconds = (topic.weekly_target_minutes ?? 0) * 60;
    if (targetSeconds > 0) {
      return Math.min(Math.max(week / targetSeconds, 0), 1);
    }
    return Math.min(Math.max(week / (5 * 3600), 0), 1);
  }, [metrics, topic.weekly_target_minutes]);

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
              <CustomTypography variant="h5" sx={{ fontWeight: 600 }}>
                {topicName}
              </CustomTypography>
              <CustomTypography variant="body2" sx={{ color: 'text.secondary' }}>
                {topicField}
              </CustomTypography>
            </Box>
          </CustomStack>
        </CustomStack>
      )}
      headerActions={(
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
      )}
      maxWidthClassName="max-w-3xl"
    >
      <CustomStack spacing={3}>
        <CustomStack direction={{ xs: 'column', sm: 'row' }} spacing={1} alignItems={{ xs: 'stretch', sm: 'center' }}>
          <OverlayActionButton label="Start session" color="#34D399" onClick={() => onStartSession(topic)}>
            <IconPlayerPlay size={16} />
          </OverlayActionButton>
          <OverlayActionButton label="Edit topic" color="#E5E7EB" onClick={() => onEdit(topic)}>
            <IconEdit size={16} />
          </OverlayActionButton>
          <OverlayActionButton label="Delete topic" color="#F87171" onClick={() => onDelete(topic)}>
            <IconTrash size={16} />
          </OverlayActionButton>
        </CustomStack>

        <CustomBox bordered sx={{ p: 3, borderRadius: 3 }}>
          <CustomStack spacing={1.5}>
            <CustomTypography variant="subtitle2" sx={{ color: 'text.secondary', textTransform: 'uppercase' }}>
              Progress
            </CustomTypography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Box sx={{ flexGrow: 1, height: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.08)' }}>
                <Box sx={{ height: '100%', width: `${momentumPercent * 100}%`, backgroundColor: accentColor, borderRadius: 999 }} />
              </Box>
              <CustomTypography variant="body2">{Math.round(momentumPercent * 100)}%</CustomTypography>
            </Box>
            {knowledgeLevel ? (
              <CustomTypography variant="body2" sx={{ color: 'text.secondary' }}>
                Knowledge level {knowledgeLevel.toFixed(1)}/10
              </CustomTypography>
            ) : null}
          </CustomStack>
        </CustomBox>

        <CustomGrid container spacing={2}>
          {kpis.map(({ label, value }) => (
            <CustomGrid item xs={12} sm={6} key={label}>
              <CustomBox bordered sx={{ p: 2, borderRadius: 2 }}>
                <CustomTypography variant="caption" sx={{ color: 'text.secondary', textTransform: 'uppercase' }}>
                  {label}
                </CustomTypography>
                <CustomTypography variant="h6" sx={{ fontWeight: 600 }}>
                  {value}
                </CustomTypography>
              </CustomBox>
            </CustomGrid>
          ))}
        </CustomGrid>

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
            <TopicResources resources={resources} onDelete={() => {}} />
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

const OverlayActionButton = ({ label, color, onClick, children }: { label: string; color: string; onClick: () => void; children: ReactNode }) => (
  <CustomButton
    variant="outlined"
    onClick={onClick}
    sx={{
      minWidth: 0,
      width: 44,
      height: 44,
      borderRadius: 1,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color,
      borderColor: `${color}66`,
      '&:hover': { borderColor: color },
    }}
    aria-label={label}
  >
    {children}
  </CustomButton>
);

export default TopicDetailOverlay;
