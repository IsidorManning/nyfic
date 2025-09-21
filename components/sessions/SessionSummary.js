"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IconTrophy, IconX } from '@tabler/icons-react';
import { IconButton, Stack } from '@mui/material';
import { useAuth } from '@/lib/AuthContext';
import KnowledgeAspect from '@/components/topics/KnowledgeAspect';
import { CustomDateField, CustomTextField, CustomButton } from '@/components/ui';
import { IconArrowDown } from '@tabler/icons-react';
import MentorPrompt from '@/components/ai/MentorPrompt';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

const SessionSummary = ({
  isVisible,
  onClose,
  topic,
  sessionId,
  initialNotes = '',
  onNotesSave,
  errorMessage = '',
}) => {
  const { user } = useAuth();
  const [showUpdate, setShowUpdate] = useState(false);
  const [values, setValues] = useState({
    theoretical: topic?.theoretical ?? 1,
    practical: topic?.practical ?? 1,
    problem_solving: topic?.problem_solving ?? 1,
    recent_practice: topic?.recent_practice ?? 1,
  });
  const [saving, setSaving] = useState(false);
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesError, setNotesError] = useState('');
  const [notesSuccess, setNotesSuccess] = useState('');
  const [nextReview, setNextReview] = useState(
    topic?.next_review ? new Date(topic.next_review).toISOString().split('T')[0] : ''
  );

  useEffect(() => {
    if (topic) {
      setValues({
        theoretical: topic.theoretical ?? 1,
        practical: topic.practical ?? 1,
        problem_solving: topic.problem_solving ?? 1,
        recent_practice: topic.recent_practice ?? 1,
      });
      setNextReview(
        topic.next_review
          ? new Date(topic.next_review).toISOString().split('T')[0]
          : ''
      );
    }
  }, [topic, showUpdate]);


  const handleChange = (field) => (val) => {
    setValues((prev) => ({ ...prev, [field]: val }));
  };

  const handleSave = async () => {
    if (!user || !topic) return;
    setSaving(true);
    const updates = {
      ...values,
      updated_at: new Date().toISOString(),
    };
    if (nextReview) {
      updates.next_review = new Date(nextReview).toISOString();
    }

    const { error } = await supabase
      .from('topics')
      .update(updates)
      .eq('topic_id', topic.topic_id)
      .eq('user_id', user.id);
    setSaving(false);
    if (!error) {
      setShowUpdate(false);
    } else {
      console.error('Failed to update topic knowledge:', error);
    }
  };

  useEffect(() => {
    setNotes(initialNotes);
  }, [initialNotes]);

  useEffect(() => {
    if (isVisible) {
      setNotesError(errorMessage || '');
      setNotesSuccess('');
    }
  }, [isVisible, errorMessage]);

  const handleSaveNotes = async () => {
    const currentNotes = notes;
    setNotesError('');
    setNotesSuccess('');
    if (!sessionId) {
      setNotesError(errorMessage || 'This session was not saved, so notes cannot be updated.');
      return;
    }
    setSavingNotes(true);
    const { error } = await supabase
      .from('study_sessions')
      .update({ notes: currentNotes })
      .eq('id', sessionId)
    setSavingNotes(false);
    if (!error) {
      setNotes('');
      setNotesSuccess('Notes saved to your session.');
      if (onNotesSave) onNotesSave(currentNotes);
    } else {
      console.error('Failed to save notes:', error);
      setNotesError('Failed to save notes. Please try again.');
    }
  };

  useEffect(() => {
    if (isVisible) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isVisible]);

  return (
    <AnimatePresence mode="wait">
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black"
        >

          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.8 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-black"
            onClick={onClose}
          />

          {/* Content */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.8, opacity: 0, y: 20 }}
            transition={{
              type: "spring",
              damping: 20,
              stiffness: 300,
              duration: 0.3
            }}
            className="relative z-10 flex items-center flex-col justify-center text-center bg-neutral-900 rounded-lg p-6 max-h-[90vh] overflow-y-auto w-11/12 sm:w-3/4 md:w-2/3 lg:w-1/2"
          >
            <MentorPrompt
              text="Ask your mentor: How could I improve next session?"
              mentorPromptKey="reflect_on_session"
              mentorContext={{ sessionId, notes }}
            />
            <motion.div
              initial={{ y: -20, opacity: 0, scale: 0.5 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -20, opacity: 0, scale: 0.5 }}
              transition={{
                delay: 0.2,
                type: "spring",
                duration: 0.3
              }}
              className="mb-6"
            >
              <IconTrophy size={64} className="text-pink mx-auto" />
            </motion.div>

            <motion.h2
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{
                delay: 0.3,
                duration: 0.3
              }}
              className="text-3xl font-bold text-white mb-4"
            >
              Great Job!
            </motion.h2>

            <motion.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{
                delay: 0.4,
                duration: 0.3
              }}
              className="text-white/60 mb-8"
            >
              You&apos;ve completed your study session. Keep being curious!
            </motion.p>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{
                delay: 0.45,
                duration: 0.3
              }}
              className="mb-4 flex flex-col"
            >
              <CustomTextField
                label="Session Notes"
                multiline
                minRows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                sx={{ mt: 1, width: 500 }}
              />
              {notesError && (
                <p className="mt-2 text-sm text-red-400">{notesError}</p>
              )}
              {notesSuccess && (
                <p className="mt-2 text-sm text-emerald-400">{notesSuccess}</p>
              )}
              <CustomButton
                variant="contained"
                onClick={handleSaveNotes}
                disabled={savingNotes || !sessionId}
                sx={{ mt: 2, color: "white", bgcolor: '#CEABB1', '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 } }}
              >
                {savingNotes ? 'Saving...' : 'Save Notes'}
              </CustomButton>
            </motion.div>

            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{
                delay: 0.5,
                duration: 0.3
              }}
              className="flex justify-center gap-4"
            >
              {topic && !showUpdate && (
                <CustomButton
                  variant="contained"
                  onClick={() => setShowUpdate(true)}
                  sx={{
                    bgcolor: '#CEABB1',
                    color: "white",
                    '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 },
                  }}
                >
                  Click to Update Knowledge
                  <IconArrowDown className='ml-2 w-5' />
                </CustomButton>
              )}

              <IconButton
                onClick={onClose}
                sx={{
                  color: 'white',
                  '&:hover': {
                    color: 'pink',
                    transform: 'scale(1.1)',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  },
                  transition: 'all 0.2s ease-in-out',
                  position: 'absolute',
                  top: '5px',
                  right: '5px',
                }}
              >
                <IconX size={24} />
              </IconButton>
            </motion.div>
            {topic && showUpdate && (
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 20, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="mt-6 bg-black/80 rounded-lg p-4  w-[80%]"
              >
                <h3 className="text-white text-lg mb-4">Update Knowledge & Next Review Session</h3>
                <Stack spacing={2}>
                  <KnowledgeAspect label="Theoretical Understanding" value={values.theoretical} onChange={handleChange('theoretical')} />
                  <KnowledgeAspect label="Practical Application" value={values.practical} onChange={handleChange('practical')} />
                  <KnowledgeAspect label="Problem-Solving Ability" value={values.problem_solving} onChange={handleChange('problem_solving')} />
                  <KnowledgeAspect label="Recent Practice" value={values.recent_practice} onChange={handleChange('recent_practice')} />
                </Stack>

                <CustomDateField
                  label="Next Review Date"
                  value={nextReview}
                  onChange={(date) => setNextReview(date ? date.format('YYYY-MM-DD') : '')}
                  defaultDate={nextReview}
                  sx={{ mt: 2, mb: 2, width: '50%' }}
                />
                <div className="flex justify-end gap-2 mt-4">
                  <CustomButton variant="text" onClick={() => setShowUpdate(false)} sx={{ color: 'white' }}>
                    Cancel
                  </CustomButton>
                  <CustomButton
                    variant="contained"
                    onClick={handleSave}
                    disabled={saving}
                    sx={{ color: "white", bgcolor: '#CEABB1', '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 } }}
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </CustomButton>
                </div>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SessionSummary; 