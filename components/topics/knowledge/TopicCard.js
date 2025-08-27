"use client"
import { useState, useEffect } from 'react';
import { IconChevronUp, IconChevronDown } from '@tabler/icons-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import KnowledgeAspect from './KnowledgeAspect';
import ResourceItem from './ResourceItem';
import ConfirmDialog from '@/components/ConfirmDialog';
import { CustomButton } from '@/components/ui';
import { formatDate } from '@/lib/utils/time';
import MentorPrompt from '@/components/mentor/MentorPrompt';
import { useOpenMentorWithPrompt } from '@/lib/useOpenMentorWithPrompt';
import { PRESET_MENTOR_PROMPTS } from '@/lib/utils/mentorPrompts';

const TopicCard = ({ topic, onUpdateTopic, onDeleteTopic }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editData, setEditData] = useState({
    name: topic.name,
    description: topic.description || '',
    field: topic.field,
    status: topic.status || 'not_started',
    theoretical: topic.theoretical,
    practical: topic.practical,
    problem_solving: topic.problem_solving,
    recent_practice: topic.recent_practice,
    resources: topic.resources || [],
    notes: topic.notes || '',
    end_date: topic.end_date ? new Date(topic.end_date).toISOString().split('T')[0] : '',
  });
  const [totalStudyTime, setTotalStudyTime] = useState(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState(null);
  const { user } = useAuth();
  const openMentorWithPrompt = useOpenMentorWithPrompt();

  useEffect(() => {
    const fetchStudyTime = async () => {
      if (!user || !topic.topic_id) return;

      try {
        const { data, error } = await supabase
          .from('study_sessions')
          .select('total_seconds')
          .eq('user_id', user.id)
          .eq('topic_id', topic.topic_id);

        if (error) throw error;

        const totalSeconds = data.reduce((sum, session) => sum + (session.total_seconds || 0), 0);
        setTotalStudyTime(totalSeconds);
      } catch (error) {
        console.error('Error fetching study time:', error);
      }
    };

    fetchStudyTime();
  }, [user, topic.topic_id]);

  const formatStudyTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const handleSave = async () => {
    if (!user) {
      setError('You must be logged in to update topics');
      return;
    }

    setIsUpdating(true);
    setError(null);

    try {
      // Transform the data to match the database schema
      const updateData = {
        name: editData.name,
        description: editData.description,
        field: editData.field,
        status: editData.status,
        theoretical: parseInt(editData.theoretical),
        practical: parseInt(editData.practical),
        problem_solving: parseInt(editData.problem_solving),
        recent_practice: parseInt(editData.recent_practice),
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

      // Call the parent's onUpdate with the updated data
      await onUpdateTopic(topic.id, {
        ...topic,
        ...updateData,
      });

      setIsEditing(false);
    } catch (error) {
      console.error('Error updating topic:', error);
      setError(error.message || 'Failed to update topic');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleResourceDelete = async (resourceId) => {
    try {
      const updatedResources = editData.resources.filter(r => r.id !== resourceId);
      setEditData(prev => ({
        ...prev,
        resources: updatedResources
      }));

      const { error } = await supabase
        .from('topics')
        .update({ resources: updatedResources })
        .eq('id', topic.id)
        .eq('user_id', user.id);

      if (error) throw error;

      await onUpdateTopic(topic.id, {
        ...topic,
        resources: updatedResources
      });
    } catch (error) {
      console.error('Error deleting resource:', error);
      setError(error.message || 'Failed to delete resource');
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    setIsDeleting(true);
    await onDeleteTopic(topic.id);
    setShowDeleteDialog(false);
  };

  const averageRating = (
    (topic.theoretical + topic.practical + topic.problem_solving + topic.recent_practice) / 4
  ).toFixed(2);

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-black-2 rounded-lg border border-theme overflow-hidden"
      >
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-500/10 text-red-500 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-xl font-semibold text-white">{topic.name}</h3>
              <p className="text-white/60 mt-1">{topic.description}</p>
              <div className="text-white/60 text-sm mt-2">
                Study Time: {formatStudyTime(totalStudyTime)}
              </div>
              {topic.next_review && (
                <div className="text-white/60 text-sm mt-1">
                  Next Review: {formatDate(new Date(topic.next_review))}
                  {topic.overdueDays > 0 && (
                    <span className="text-red-500 ml-2">(Overdue {topic.overdueDays}d)</span>
                  )}
                </div>
              )}
            </div>
            <CustomButton
              onClick={() => setIsExpanded(!isExpanded)}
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
                <span className="text-white">{averageRating}/10</span>
              </div>
              <div className="w-full bg-mbg-3 rounded-full h-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(averageRating / 10) * 100}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="bg-yellow-400 h-2 rounded-full"
                />
              </div>
            </div>
            <div className="px-3 py-1 rounded-full text-sm font-medium"
              style={{
                backgroundColor:
                  topic.status === 'not_started' ? '#4B5563' :
                    topic.status === 'in_progress' ? '#3B82F6' :
                      topic.status === 'reviewing' ? '#8B5CF6' :
                        '#10B981'
              }}>
              {topic.status === 'not_started' ? 'Not Started' :
                topic.status === 'in_progress' ? 'In Progress' :
                  topic.status === 'reviewing' ? 'Reviewing' :
                    'Mastered'}
            </div>
          </div>

          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{
                  duration: 0.3,
                  ease: [0.4, 0, 0.2, 1],
                  opacity: { duration: 0.2 }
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
                      className="space-y-4"
                    >
                      <div>
                        <label className="block text-white mb-1">Topic Name</label>
                        <input
                          type="text"
                          value={editData.name}
                          onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                          className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
                          required
                        />
                      </div>

                      <div>
                        <label className="block text-white mb-1">Description</label>
                        <textarea
                          value={editData.description}
                          onChange={(e) => setEditData({ ...editData, description: e.target.value })}
                          className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
                          rows="3"
                        />
                      </div>

                      <div>
                        <label className="block text-white mb-1">Learning Status</label>
                        <select
                          value={editData.status}
                          onChange={(e) => setEditData({ ...editData, status: e.target.value })}
                          className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
                        >
                          <option value="not_started">Not Started</option>
                          <option value="in_progress">In Progress</option>
                          <option value="reviewing">Reviewing</option>
                          <option value="mastered">Mastered</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-white mb-1">Target End Date (Optional)</label>
                        <input
                          type="date"
                          value={editData.end_date}
                          onChange={(e) => setEditData({ ...editData, end_date: e.target.value })}
                          className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
                        />
                      </div>

                      <div>
                        <label className="block text-white mb-1">Knowledge Assessment</label>
                        <div className="space-y-4 mt-2">
                          <KnowledgeAspect
                            label="Theoretical Understanding"
                            value={editData.theoretical}
                            onChange={(value) => setEditData({ ...editData, theoretical: value })}
                          />
                          <KnowledgeAspect
                            label="Practical Application"
                            value={editData.practical}
                            onChange={(value) => setEditData({ ...editData, practical: value })}
                          />
                          <KnowledgeAspect
                            label="Problem-Solving Ability"
                            value={editData.problem_solving}
                            onChange={(value) => setEditData({ ...editData, problem_solving: value })}
                          />
                          <KnowledgeAspect
                            label="Recent Practice"
                            value={editData.recent_practice}
                            onChange={(value) => setEditData({ ...editData, recent_practice: value })}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-white mb-1">Notes</label>
                        <textarea
                          value={editData.notes}
                          onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
                          className="w-full p-2 rounded-lg bg-black-3 border border-theme text-white"
                          rows="3"
                          placeholder="Add any notes about this topic..."
                        />
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={handleSave}
                          disabled={isUpdating}
                          className={`flex-1 bg-pink text-white py-2 rounded-lg transition-colors ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'hover:bg-pink/80'
                            }`}
                        >
                          {isUpdating ? 'Saving...' : 'Save Changes'}
                        </button>
                        <button
                          onClick={() => {
                            setEditData(topic);
                            setIsEditing(false);
                            setError(null);
                          }}
                          disabled={isUpdating}
                          className={`flex-1 bg-black-3 text-white py-2 rounded-lg transition-colors ${isUpdating ? 'opacity-50 cursor-not-allowed' : 'hover:bg-black-4'
                            }`}
                        >
                          Cancel
                        </button>
                      </div>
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
                              <span className="text-white">{topic.theoretical}/10</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-white/60">Practical</span>
                              <span className="text-white">{topic.practical}/10</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-white/60">Problem-Solving</span>
                              <span className="text-white">{topic.problem_solving}/10</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-white/60">Recent Practice</span>
                              <span className="text-white">{topic.recent_practice}/10</span>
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
                              onClick={handleDeleteClick}
                              sx={{
                                color: 'red',
                                borderColor: 'red',
                              }}
                            >
                              Delete Topic
                            </CustomButton>
                          </div>
                        </div>
                        <div>
                          <h4 className="text-white font-medium mb-2">Learning Resources</h4>
                          {topic.resources?.length > 0 ? (
                            <div className="space-y-2">
                              {topic.resources.map((resource) => (
                                <ResourceItem
                                  key={resource.id}
                                  resource={resource}
                                  onDelete={handleResourceDelete}
                                />
                              ))}
                            </div>
                          ) : (
                            <p className="text-white/60 text-sm">No resources added yet</p>
                          )}
                        </div>
                      </div>
                      {topic.notes && (
                        <div className="mt-4">
                          <h4 className="text-white font-medium mb-2">Notes</h4>
                          <p className="text-white/80 text-sm">{topic.notes}</p>
                        </div>
                      )}
                      <MentorPrompt
                        text="Discuss this topic with mentor"
                        onClick={() =>
                          openMentorWithPrompt(
                            PRESET_MENTOR_PROMPTS.discuss_topic.prompt(topic.name),
                            { topicId: topic.id }
                          )
                        }
                      />
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
      <ConfirmDialog
        isOpen={showDeleteDialog}
        onClose={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteConfirm}
        message={'Delete ' + topic.name + "?"}
        confirmText='Delete Topic'
        cancelText='Cancel'
      />
    </>
  );
};

export default TopicCard; 