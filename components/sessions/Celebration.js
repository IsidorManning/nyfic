"use client";

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IconTrophy, IconX } from '@tabler/icons-react';
import { IconButton, Button, Stack } from '@mui/material';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import KnowledgeAspect from '@/components/topics/knowledge/KnowledgeAspect';

const Celebration = ({ isVisible, onClose, topic }) => {
  const { user } = useAuth();
  const [showUpdate, setShowUpdate] = useState(false);
  const [values, setValues] = useState({
    theoretical: topic?.theoretical || 1,
    practical: topic?.practical || 1,
    problem_solving: topic?.problem_solving || 1,
    recent_practice: topic?.recent_practice || 1,
  });
  const [saving, setSaving] = useState(false);
  const [nextReview, setNextReview] = useState(
    topic?.next_review ? new Date(topic.next_review).toISOString().split('T')[0] : ''
  );

  const handleChange = (field) => (val) => {
    setValues((prev) => ({ ...prev, [field]: val }));
  };

  const handleSave = async () => {
    if (!user || !topic) return;
    setSaving(true);
    const updates = {
      ...values,
      average_knowledge: (
        (values.theoretical +
          values.practical +
          values.problem_solving +
          values.recent_practice) /
        4
      ).toFixed(2),
      updated_at: new Date().toISOString(),
    };
    if (nextReview) {
      updates.next_review = new Date(nextReview).toISOString();
    }

    console.log(topic)
    const { error } = await supabase
      .from('topics')
      .update(updates)
      .eq('topic_id', topic.id) // topic.id here is the same as the topic_id you see in Supabase
      .eq('user_id', user.id);
    setSaving(false);
    if (!error) {
      setShowUpdate(false);
    } else {
      console.error('Failed to update topic knowledge:', error);
    }
  };

  return (
    <AnimatePresence mode="wait">
      {isVisible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex items-center justify-center"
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
            className="relative z-10 text-center"
          >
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
              You&apos;ve completed your study session. Keep up the amazing work!
            </motion.p>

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
                <Button
                  variant="contained"
                  onClick={() => setShowUpdate(true)}
                  sx={{
                    bgcolor: '#CEABB1',
                    '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 },
                  }}
                >
                  Update Knowledge
                </Button>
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
                className="mt-6 bg-black/80 border border-[#CEABB1] rounded-lg p-4"
              >
                <h3 className="text-white text-lg mb-4">Update Knowledge & Next Review Session</h3>
                <Stack spacing={2}>
                  <KnowledgeAspect label="Theoretical Understanding" value={values.theoretical} onChange={handleChange('theoretical')} />
                  <KnowledgeAspect label="Practical Application" value={values.practical} onChange={handleChange('practical')} />
                  <KnowledgeAspect label="Problem-Solving Ability" value={values.problem_solving} onChange={handleChange('problem_solving')} />
                  <KnowledgeAspect label="Recent Practice" value={values.recent_practice} onChange={handleChange('recent_practice')} />
                </Stack>
                <div className="mt-4 text-right">
                  <label className="block text-sm text-white mb-1">Next Review Date</label>
                  <input
                    type="date"
                    value={nextReview}
                    onChange={(e) => setNextReview(e.target.value)}
                    className="bg-black-2 border border-mbg-3 rounded px-2 py-1 text-white text-sm"
                  />
                </div>
                <div className="flex justify-end gap-2 mt-4">
                  <Button variant="text" onClick={() => setShowUpdate(false)} sx={{ color: 'white' }}>Cancel</Button>
                  <Button
                    variant="contained"
                    onClick={handleSave}
                    disabled={saving}
                    sx={{ bgcolor: '#CEABB1', '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 } }}
                  >
                    {saving ? 'Saving...' : 'Save'}
                  </Button>
                </div>
              </motion.div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Celebration; 