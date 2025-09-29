"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { IconTrophy, IconX } from '@tabler/icons-react';
import { IconButton, Stack } from '@mui/material';
import { useAuth } from '@/lib/AuthContext';
import KnowledgeAspect from '@/components/topics/KnowledgeAspect';
import { CustomTextField, CustomButton } from '@/components/ui';
import MentorPrompt from '@/components/ai/MentorPrompt';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { formatHumanDuration } from '@/lib/format';

const supabase = createBrowserSupabase();

const coerceSeconds = (value) => {
  if (value == null) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.max(0, Math.floor(value));
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return 0;
    const numeric = Number(trimmed);
    if (!Number.isNaN(numeric)) {
      return Math.max(0, Math.floor(numeric));
    }
    const match = trimmed.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
    if (match) {
      const hours = Number(match[1] ?? 0);
      const minutes = Number(match[2] ?? 0);
      const seconds = Number(match[3] ?? 0);
      return Math.max(0, hours * 3600 + minutes * 60 + seconds);
    }
  }
  if (value && typeof value === 'object') {
    const nested = value.seconds ?? value.total_seconds ?? value.duration;
    if (nested != null) {
      return coerceSeconds(nested);
    }
  }
  return 0;
};

const statsHaveData = (stats) => {
  if (!stats) return false;
  const {
    focusSeconds = 0,
    breakSeconds = 0,
    pausedSeconds = 0,
    addedSeconds = 0,
    startTime,
    endTime,
  } = stats;
  if (focusSeconds || breakSeconds || pausedSeconds || addedSeconds) return true;
  return Boolean(startTime) || Boolean(endTime);
};

const SessionSummary = ({
  isVisible,
  onClose,
  onStartNewSession,
  topic,
  sessionId,
  sessionStats,
  initialNotes = '',
  onNotesSave,
  errorMessage = '',
  isFinalizing = false,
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
  const [pendingNotes, setPendingNotes] = useState('');
  const [notesError, setNotesError] = useState('');
  const [notesSuccess, setNotesSuccess] = useState('');
  // Removed next review date selection (spaced repetition not implemented yet)
  const notesFieldRef = useRef(null);

  const [resolvedStats, setResolvedStats] = useState(sessionStats);
  const [statsLoading, setStatsLoading] = useState(false);

  useEffect(() => {
    const hasTopic = Boolean(topic && topic.topic_id && topic.name);
    if (hasTopic) {
      setValues({
        theoretical: topic.theoretical ?? 1,
        practical: topic.practical ?? 1,
        problem_solving: topic.problem_solving ?? 1,
        recent_practice: topic.recent_practice ?? 1,
      });
      // No next review date handling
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
    // Next review date removed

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
    setResolvedStats(sessionStats);
  }, [sessionStats]);

  useEffect(() => {
    if (isVisible) {
      setNotesError(errorMessage || '');
      setNotesSuccess('');
    }
  }, [isVisible, errorMessage]);

  useEffect(() => {
    if (!isVisible || !sessionId) {
      setStatsLoading(false);
      return;
    }
    if (statsHaveData(sessionStats) || statsHaveData(resolvedStats)) {
      setStatsLoading(false);
      return;
    }

    let cancelled = false;
    setStatsLoading(true);

    const loadMetrics = async () => {
      try {
        const { data, error } = await supabase
          .from('study_sessions')
          .select('total_seconds, break_time, paused_seconds, added_time, start_time, end_time, pomodoro')
          .eq('id', sessionId)
          .maybeSingle();

        if (error) {
          console.error('Failed to load session metrics:', error);
          return;
        }
        if (!data || cancelled) return;

        setResolvedStats({
          focusSeconds: coerceSeconds(data.total_seconds ?? data.duration ?? 0),
          breakSeconds: coerceSeconds(data.break_time ?? data.break_seconds ?? 0),
          pausedSeconds: coerceSeconds(data.paused_seconds ?? data.pause_seconds ?? 0),
          addedSeconds: coerceSeconds(data.added_time ?? data.added_seconds ?? 0),
          startTime: data.start_time ?? null,
          endTime: data.end_time ?? null,
          isPomodoroSession: Boolean(data.pomodoro),
        });
      } catch (err) {
        console.error('Failed to load session metrics:', err);
      } finally {
        if (!cancelled) {
          setStatsLoading(false);
        }
      }
    };

    loadMetrics();

    return () => {
      cancelled = true;
    };
  }, [isVisible, sessionId, sessionStats, resolvedStats]);

  useEffect(() => {
    const writePending = async () => {
      if (!pendingNotes || !sessionId) return;
      setSavingNotes(true);
      const { error } = await supabase
        .from('study_sessions')
        .update({ notes: pendingNotes })
        .eq('id', sessionId);
      setSavingNotes(false);
      if (!error) {
        setNotes('');
        setPendingNotes('');
        setNotesSuccess('Notes saved to your session.');
        if (onNotesSave) onNotesSave(pendingNotes);
      } else {
        console.error('Failed to save pending notes:', error);
        setNotesError('Failed to save notes. Please try again.');
      }
    };
    writePending();
  }, [pendingNotes, sessionId, onNotesSave]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (!isVisible) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isVisible]);

  const handleSaveNotes = async () => {
    const currentNotes = notes;
    setNotesError('');
    setNotesSuccess('');

    if (!sessionId) {
      setPendingNotes(currentNotes);
      setNotesSuccess('We will save your notes once the session finishes syncing.');
      return;
    }

    setSavingNotes(true);
    const { error } = await supabase
      .from('study_sessions')
      .update({ notes: currentNotes })
      .eq('id', sessionId);
    setSavingNotes(false);
    if (!error) {
      setNotesSuccess('Notes saved to your session.');
      if (onNotesSave) onNotesSave(currentNotes);
    } else {
      console.error('Failed to save notes:', error);
      setNotesError('Failed to save notes. Please try again.');
    }
  };

  const handleLogNotesClick = () => {
    if (notesFieldRef.current) {
      notesFieldRef.current.focus();
      notesFieldRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const metrics = useMemo(() => {
    if (!resolvedStats) return [];
    const base = [
      { key: 'focus', label: 'Focus time', seconds: resolvedStats.focusSeconds },
      { key: 'break', label: 'Break time', seconds: resolvedStats.breakSeconds },
      { key: 'paused', label: 'Paused time', seconds: resolvedStats.pausedSeconds },
      { key: 'added', label: 'Added time', seconds: resolvedStats.addedSeconds },
    ];

    return base
      .filter((metric) => {
        if (metric.key === 'break' && !resolvedStats.isPomodoroSession) {
          return false;
        }
        return metric.key === 'focus' || metric.seconds > 0;
      })
      .map((metric) => ({
        label: metric.label,
        value: formatHumanDuration(metric.seconds ?? 0),
      }));
  }, [resolvedStats]);

  const sessionWindow = useMemo(() => {
    if (!resolvedStats?.startTime || !resolvedStats?.endTime) return null;
    const start = new Date(resolvedStats.startTime);
    const end = new Date(resolvedStats.endTime);
    const formatter = new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `From ${formatter.format(start)} to ${formatter.format(end)}`;
  }, [resolvedStats]);

  const hasMetrics = metrics.length > 0;

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/80 px-4 py-8 sm:px-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="mx-auto flex min-h-full w-full max-w-6xl items-center justify-center">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="relative w-full max-h-[calc(100vh-4rem)] overflow-y-auto rounded-3xl border border-white/10 bg-neutral-900/95 p-6 text-white shadow-2xl sm:p-8"
            >
              <IconButton
                onClick={onClose}
                sx={{
                  color: 'white',
                  '&:hover': {
                    color: 'pink',
                    transform: 'scale(1.05)',
                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                  },
                  transition: 'all 0.2s ease-in-out',
                  position: 'absolute',
                  top: 12,
                  right: 12,
                }}
                aria-label="Close summary"
              >
                <IconX size={22} />
              </IconButton>

              <div className="flex flex-col items-center gap-3 text-center">
                <IconTrophy size={48} className="text-pink" />
                <div>
                  <h2 className="text-2xl font-semibold sm:text-3xl">Great Job!</h2>
                  <p className="mt-1 text-sm text-white/70 sm:text-base">
                    You&apos;ve completed your study session. Keep being curious!
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3">
                  <CustomButton
                    onClick={handleLogNotesClick}
                    sx={{ bgcolor: '#CEABB1', color: 'black', '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 } }}
                  >
                    Log Notes
                  </CustomButton>
                  <CustomButton
                    variant="outlined"
                    onClick={onStartNewSession}
                    sx={{
                      borderColor: '#CEABB1',
                      color: '#CEABB1',
                      '&:hover': { borderColor: '#CEABB1', bgcolor: 'rgba(206, 171, 177, 0.12)' },
                    }}
                  >
                    Start New Session
                  </CustomButton>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
                <section className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-black/60 p-4 text-left sm:p-5">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Session Metrics</h3>
                    <p className="text-sm text-white/50">
                      A quick recap of where your focus time went.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {metrics.map((metric) => (
                      <div key={metric.label} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5">
                        <p className="text-xs uppercase tracking-wide text-white/60">{metric.label}</p>
                        <p className="mt-1 text-lg font-semibold text-white">{metric.value}</p>
                      </div>
                    ))}
                  </div>
                  {!hasMetrics && (
                    <p className="text-sm text-white/50">
                      {statsLoading ? 'Syncing your session metrics...' : 'No metrics recorded for this session yet.'}
                    </p>
                  )}
                  {sessionWindow && (
                    <div className="text-xs uppercase tracking-wide text-white/40">{sessionWindow}</div>
                  )}
                </section>

                <section className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-black/60 p-4 text-left sm:p-5">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Session Notes</h3>
                    <p className="text-sm text-white/50">
                      Capture highlights while everything is still fresh.
                    </p>
                  </div>
                  <CustomTextField
                    label="Notes"
                    multiline
                    minRows={6}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    inputRef={notesFieldRef}
                  />
                  {notesError && <p className="text-sm text-red-400">{notesError}</p>}
                  {notesSuccess && <p className="text-sm text-emerald-400">{notesSuccess}</p>}
                  <div className="flex justify-end">
                    <CustomButton
                      variant="contained"
                      onClick={handleSaveNotes}
                      disabled={savingNotes}
                      sx={{ color: 'white', bgcolor: '#CEABB1', '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 } }}
                    >
                      {savingNotes ? 'Saving...' : 'Save Notes'}
                    </CustomButton>
                  </div>
                  <MentorPrompt
                    mentorPromptKey="reflect_on_session"
                    mentorContext={{ sessionId, notes }}
                  />
                </section>
              </div>

              {Boolean(topic && topic.topic_id && topic.name) && (
                <motion.div
                  initial={{ y: 20, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: 20, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                  className="mt-5 rounded-2xl border border-white/10 bg-black/60 p-4 text-left sm:p-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-white">Knowledge follow-up</h3>
                      <p className="text-sm text-white/50">
                        Update your mastery levels if you&apos;d like.
                      </p>
                    </div>
                    <CustomButton
                      onClick={() => setShowUpdate((prev) => !prev)}
                      sx={{
                        bgcolor: '#CEABB1',
                        color: 'black',
                        '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 },
                      }}
                    >
                      {showUpdate ? 'Close' : 'Update Knowledge'}
                    </CustomButton>
                  </div>
                  <AnimatePresence initial={false}>
                    {showUpdate && (
                      <motion.div
                        key="knowledge-panel"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="mt-5 rounded-xl border border-white/10 bg-black/60 p-4">
                          <Stack spacing={2}>
                            <KnowledgeAspect label="Theoretical Understanding" value={values.theoretical} onChange={handleChange('theoretical')} />
                            <KnowledgeAspect label="Practical Application" value={values.practical} onChange={handleChange('practical')} />
                            <KnowledgeAspect label="Problem-Solving Ability" value={values.problem_solving} onChange={handleChange('problem_solving')} />
                            <KnowledgeAspect label="Recent Practice" value={values.recent_practice} onChange={handleChange('recent_practice')} />
                          </Stack>

                          {/* Next review date picker removed */}
                          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                            <CustomButton variant="text" onClick={() => setShowUpdate(false)} sx={{ color: 'white' }}>
                              Cancel
                            </CustomButton>
                            <CustomButton
                              variant="contained"
                              onClick={handleSave}
                              disabled={saving}
                              sx={{ color: 'white', bgcolor: '#CEABB1', '&:hover': { bgcolor: '#CEABB1', opacity: 0.9 } }}
                            >
                              {saving ? 'Saving...' : 'Save'}
                            </CustomButton>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default SessionSummary;
