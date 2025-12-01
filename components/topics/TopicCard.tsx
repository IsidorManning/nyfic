"use client";

import { useState } from 'react';
import { IconChevronUp, IconChevronDown } from '@tabler/icons-react';
import { motion, AnimatePresence } from 'framer-motion';

import { useAuth } from '@/lib/AuthContext';
import ConfirmDialog from '@/components/ConfirmDialog';
import { CustomButton } from '@/components/ui';
import { formatDate, formatHoursMinutes } from '@/lib/utils/time';
import MentorPrompt from '@/components/ai/MentorPrompt';
import TopicEditForm from './TopicEditForm';
import TopicResources from './TopicResources';
import { useTopicStudyTime } from '@/lib/hooks/topics/useTopicStudyTime';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import type { TopicRecord } from '@/lib/hooks/useTopics';

type TopicResource = {
  id: string;
  title?: string;
  type?: string;
  [key: string]: unknown;
};

type LegacyTopicRecord = TopicRecord & {
  theoretical?: number | string | null;
  practical?: number | string | null;
  problem_solving?: number | string | null;
  recent_practice?: number | string | null;
  status?: string | null;
  resources?: TopicResource[] | null;
  notes?: string | null;
  next_review?: string | null;
  overdueDays?: number | null;
  end_date?: string | null;
  field?: string | null;
};

type TopicCardProps = {
  topic: LegacyTopicRecord;
  onUpdateTopic: (topicId: string, updatedTopic: LegacyTopicRecord) => Promise<void> | void;
  onDeleteTopic: (topicId: string) => Promise<void> | void;
};

type TopicEditState = {
  name: string;
  description: string;
  field: string;
  status: string;
  theoretical: number;
  practical: number;
  problem_solving: number;
  recent_practice: number;
  resources: TopicResource[];
  notes: string;
  end_date: string | undefined;
};

const supabase = createBrowserSupabase();

const toNumber = (value: unknown, fallback = 0) => {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toStringValue = (value: unknown, fallback = '') =>
  typeof value === 'string' ? value : fallback;

const toEditState = (topic: LegacyTopicRecord): TopicEditState => ({
  name: toStringValue(topic.name, 'Untitled topic'),
  description: toStringValue(topic.description ?? '', ''),
  field: toStringValue(topic.field ?? '', ''),
  status: toStringValue(topic.status ?? 'not_started', 'not_started'),
  theoretical: toNumber(topic.theoretical, 0),
  practical: toNumber(topic.practical, 0),
  problem_solving: toNumber(topic.problem_solving, 0),
  recent_practice: toNumber(topic.recent_practice, 0),
  resources: Array.isArray(topic.resources) ? (topic.resources as TopicResource[]) : [],
  notes: toStringValue(topic.notes ?? '', ''),
  end_date: topic.end_date ? new Date(topic.end_date).toISOString().split('T')[0] : '',
});

const formatStudyTime = (seconds: number) => {
  const formatted = formatHoursMinutes(seconds / 3600);
  return formatted.startsWith('0h ') ? formatted.slice(3) : formatted;
};

const TopicCard = ({ topic, onUpdateTopic, onDeleteTopic }: TopicCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editData, setEditData] = useState<TopicEditState>(() => toEditState(topic));
  const totalStudyTime = useTopicStudyTime((topic.topic_id as string | null) ?? topic.id);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const handleSave = async () => {
    if (!user) {
      setError('You must be logged in to update topics');
      return;
    }

    setIsUpdating(true);
    setError(null);

    try {
      const updateData = {
        name: editData.name,
        description: editData.description,
        field: editData.field,
        status: editData.status,
        theoretical: Number(editData.theoretical),
        practical: Number(editData.practical),
        problem_solving: Number(editData.problem_solving),
        recent_practice: Number(editData.recent_practice),
        resources: editData.resources,
        notes: editData.notes,
        end_date: editData.end_date ? new Date(editData.end_date).toISOString() : null,
        updated_at: new Date().toISOString(),
      };

      const { error: updateError } = await supabase
        .from('topics')
        .update(updateData)
        .eq('id', topic.id)
        .eq('user_id', user.id);

      if (updateError) throw updateError;

      await onUpdateTopic(topic.id, {
        ...topic,
        ...updateData,
      });

      setIsEditing(false);
    } catch (err) {
      console.error('Error updating topic:', err);
      const message = err instanceof Error ? err.message : 'Failed to update topic';
      setError(message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleResourceDelete = async (resourceId: string) => {
    if (!user) {
      setError('You must be logged in to update topics');
      return;
    }
    try {
      const updatedResources = editData.resources.filter((resource) => resource.id !== resourceId);
      setEditData((prev) => ({
        ...prev,
        resources: updatedResources,
      }));

      const { error: deleteError } = await supabase
        .from('topics')
        .update({ resources: updatedResources })
        .eq('id', topic.id)
        .eq('user_id', user.id);

      if (deleteError) throw deleteError;

      await onUpdateTopic(topic.id, {
        ...topic,
        resources: updatedResources,
      });
    } catch (err) {
      console.error('Error deleting resource:', err);
      const message = err instanceof Error ? err.message : 'Failed to delete resource';
      setError(message);
    }
  };

  const handleDeleteConfirm = async () => {
    await onDeleteTopic(topic.id);
    setShowDeleteDialog(false);
  };

  const theoretical = toNumber(topic.theoretical, 0);
  const practical = toNumber(topic.practical, 0);
  const problemSolving = toNumber(topic.problem_solving, 0);
  const recentPractice = toNumber(topic.recent_practice, 0);
  const averageRatingValue = (theoretical + practical + problemSolving + recentPractice) / 4;
  const averageRatingLabel = averageRatingValue.toFixed(2);

  const topicName = toStringValue(topic.name, 'Untitled topic');
  const topicDescription = toStringValue(topic.description ?? '', '');
  const topicStatus = toStringValue(topic.status ?? 'not_started', 'not_started');
  const nextReview = typeof topic.next_review === 'string' ? topic.next_review : null;
  const overdueDays = toNumber(topic.overdueDays, 0);
  const topicNotes = toStringValue(topic.notes ?? '', '');
  const topicResources = Array.isArray(topic.resources) ? (topic.resources as TopicResource[]) : [];

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-black-2 rounded-lg border border-theme overflow-hidden"
      >
        <div className="p-6">
          {error ? (
            <div className="mb-4 p-3 bg-red-500/10 text-red-500 rounded-lg text-sm">{error}</div>
          ) : null}

          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-semibold text-white">{topicName}</h3>
              <p className="text-white/60 mt-1">{topicDescription}</p>
              <div className="text-white/60 text-sm mt-2">
                Study Time: {formatStudyTime(totalStudyTime)}
              </div>
              {nextReview ? (
                <div className="text-white/60 text-sm mt-1">
                  Next Review: {formatDate(new Date(nextReview))}
                  {overdueDays > 0 ? (
                    <span className="text-red-500 ml-2">(Overdue {overdueDays}d)</span>
                  ) : null}
                </div>
              ) : null}
            </div>
            <CustomButton
              onClick={() => setIsExpanded((prev) => !prev)}
              sx={{
                color: 'white',
                borderColor: 'transparent',
              }}
            >
              {isExpanded ? <IconChevronUp size={24} /> : <IconChevronDown size={24} />}
            </CustomButton>
          </div>

          <div className="flex items-center gap-4 mb-4">
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-acc-2">Overall Knowledge</span>
                <span className="text-white">{averageRatingLabel}/10</span>
              </div>
              <div className="w-full bg-mbg-3 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(Math.max(averageRatingValue / 10, 0), 1) * 100}%` }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="bg-yellow-400 h-2 rounded-full"
                />
              </div>
            </div>
            <div
              className="px-3 py-1 rounded-full text-sm font-medium"
              style={{
                backgroundColor:
                  topicStatus === 'not_started'
                    ? '#4B5563'
                    : topicStatus === 'in_progress'
                      ? '#3B82F6'
                      : topicStatus === 'reviewing'
                        ? '#8B5CF6'
                        : '#10B981',
              }}
            >
              {topicStatus === 'not_started'
                ? 'Not Started'
                : topicStatus === 'in_progress'
                  ? 'In Progress'
                  : topicStatus === 'reviewing'
                    ? 'Reviewing'
                    : 'Mastered'}
            </div>
          </div>

          <AnimatePresence>
            {isExpanded ? (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{
                  duration: 0.3,
                  ease: [0.4, 0, 0.2, 1],
                  opacity: { duration: 0.2 },
                }}
                className="mt-6 space-y-6 overflow-hidden"
              >
                <AnimatePresence mode="wait">
                  {isEditing ? (
                    <motion.div
                      key="edit"
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <TopicEditForm
                        editData={editData}
                        setEditData={setEditData}
                        isUpdating={isUpdating}
                        onSave={handleSave}
                        onCancel={() => {
                          setEditData(toEditState(topic));
                          setIsEditing(false);
                          setError(null);
                        }}
                      />
                    </motion.div>
                  ) : (
                    <motion.div
                      key="view"
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -20, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <h4 className="text-white font-medium mb-2">Knowledge Aspects</h4>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-white/60">Theoretical</span>
                              <span className="text-white">{theoretical}/10</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-white/60">Practical</span>
                              <span className="text-white">{practical}/10</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-white/60">Problem-Solving</span>
                              <span className="text-white">{problemSolving}/10</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-white/60">Recent Practice</span>
                              <span className="text-white">{recentPractice}/10</span>
                            </div>
                          </div>
                          <div className="flex gap-4 mt-4 p-2">
                            <CustomButton
                              onClick={() => setIsEditing(true)}
                              sx={{
                                color: 'green',
                                borderColor: 'green',
                              }}
                            >
                              Edit Topic
                            </CustomButton>
                            <CustomButton
                              onClick={() => setShowDeleteDialog(true)}
                              sx={{
                                color: 'red',
                                borderColor: 'red',
                              }}
                            >
                              Delete Topic
                            </CustomButton>
                          </div>
                        </div>
                        <TopicResources resources={topicResources} onDelete={handleResourceDelete} />
                      </div>
                      {topicNotes ? (
                        <div className="mt-4">
                          <h4 className="text-white font-medium mb-2">Notes</h4>
                          <p className="text-white/80 text-sm">{topicNotes}</p>
                        </div>
                      ) : null}
                      <MentorPrompt
                        text="Discuss this topic with mentor"
                        mentorPromptKey="discuss_topic"
                        mentorContext={{ topicId: topic.id, topicName }}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </motion.div>
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        message={`Delete ${topicName}?`}
        confirmText="Delete Topic"
        cancelText="Cancel"
      />
    </>
  );
};

export default TopicCard;
