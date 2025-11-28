"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CustomTextField, CustomButton, CustomDropdown, CustomDateTimeField, CustomCheckbox, CustomSlider } from "@/components/ui";
import { FormControlLabel } from "@mui/material";
import type { SelectChangeEvent } from "@mui/material/Select";
import dayjs from "dayjs";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { useAuth } from "@/lib/AuthContext";
import { useTopics, type TopicRecord } from "@/lib/hooks/useTopics";
import ConfirmDialog from "@/components/ConfirmDialog";
import { IconDeviceFloppy, IconTrash, IconArrowLeft } from "@tabler/icons-react";
import { formatDate, formatTime } from "@/lib/utils/time";
import SectionCard from "@/components/SectionCard";
import CustomAccordion from "@/components/CustomAccordion";

const supabase = createBrowserSupabase();

type Props = {
  sessionId: string;
  onSaved?: () => void;
  onDeleted?: () => void;
};

type TimeTouch = 'start' | 'end' | 'duration';
const MAX_DURATION_MS = 16 * 60 * 60 * 1000; // 16h clamp

export default function SessionEditor({ sessionId, onSaved, onDeleted }: Props) {
  const { user } = useAuth();
  const router = useRouter();
  const { topics } = useTopics(user);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<any | null>(null);

  // Core time state
  const [startAt, setStartAt] = useState<Date | null>(null);
  const [endAt, setEndAt] = useState<Date | null>(null);
  const [durationMs, setDurationMs] = useState<number>(0);
  const [breakMs, setBreakMs] = useState<number>(0);
  const [extraMs, setExtraMs] = useState<number>(0);
  const [lastTouched, setLastTouched] = useState<TimeTouch>('duration');
  const lastTouchedRef = useRef<TimeTouch>('duration');
  useEffect(() => { lastTouchedRef.current = lastTouched; }, [lastTouched]);

  // UI state
  const [notes, setNotes] = useState<string>("");
  const [topicId, setTopicId] = useState<string | null>(null);
  const [topicName, setTopicName] = useState<string>("");
  const [pomodoro, setPomodoro] = useState<boolean>(false);
  const [interrupted, setInterrupted] = useState<boolean>(false);
  const [confirmDeleteVisible, setConfirmDeleteVisible] = useState(false);
  const [deletePending, setDeletePending] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string>("");
  const [slider, setSlider] = useState<number>(0);
  const [durationInput, setDurationInput] = useState<string>("");
  const [durationError, setDurationError] = useState<string>("");

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (!user || !sessionId) return;
      setLoading(true);
      const { data: rows, error } = await supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', user.id)
        .eq('id', sessionId)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        console.error('Failed to load session', error);
        setData(null);
      } else {
        setData(rows);
        const s = rows?.start_time ? dayjs(rows.start_time).toDate() : null;
        const e = rows?.end_time ? dayjs(rows.end_time).toDate() : null;
        setStartAt(s);
        setEndAt(e);
        setDurationMs(s && e ? Math.max(0, e.getTime() - s.getTime()) : 0);
        setNotes(rows?.notes || "");
        setTopicId(rows?.topic_id || null);
        setTopicName(rows?.topic_name || "");
        setPomodoro(Boolean(rows?.pomodoro));
        setBreakMs(Math.max(0, (rows?.break_time || 0) * 1000));
        setExtraMs(Math.max(0, (rows?.added_time || 0) * 1000));
        setInterrupted(Boolean(rows?.interrupted));
      }
      setLoading(false);
    };
    run();
    return () => { cancelled = true; };
  }, [user, sessionId]);

  const computedTotalMs = useMemo(() => Math.max(0, durationMs - breakMs + extraMs), [durationMs, breakMs, extraMs]);

  const clampDuration = (ms: number) => Math.max(0, Math.min(ms, MAX_DURATION_MS));
  const formatHMS = (ms: number) => {
    const total = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };
  const formatHM = (ms: number) => {
    const totalMin = Math.round(ms / 60000);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${h}h ${m}m`;
  };
  const parseDurationToMs = (value: string): number | null => {
    const mm = String(value).trim().match(/^\s*(\d+):(\d{1,2})(?::(\d{1,2}))?\s*$/);
    if (!mm) return null;
    const [, hours, minutes, seconds] = mm;
    if (!hours || !minutes) return null;
    const h = parseInt(hours, 10);
    const m = parseInt(minutes, 10);
    const s = seconds ? parseInt(seconds, 10) : 0;
    if (m > 59 || s > 59) return null;
    return (h * 3600 + m * 60 + s) * 1000;
  };

  const setDuration = (nextMs: number) => {
    const clamped = clampDuration(nextMs);
    setDurationMs(clamped);
    if (advancedOpen) {
      const keep: TimeTouch = lastTouchedRef.current === 'end' ? 'end' : 'start';
      if (keep === 'end') {
        if (endAt) setStartAt(new Date(endAt.getTime() - clamped));
      } else {
        if (startAt) setEndAt(new Date(startAt.getTime() + clamped));
      }
    } else {
      if (startAt) setEndAt(new Date(startAt.getTime() + clamped));
    }
    setLastTouched('duration');
  };

  // Keep duration synced from endpoints edits
  useEffect(() => {
    if (startAt && endAt) {
      const diff = Math.max(0, endAt.getTime() - startAt.getTime());
      setDurationMs(clampDuration(diff));
    }
  }, [startAt, endAt]);
  // Sync input text
  useEffect(() => { setDurationInput(formatHMS(durationMs)); }, [durationMs]);

  const handleSave = async () => {
    if (!user || !sessionId) return;
    setSaving(true);
    const updates: any = {
      notes,
      pomodoro,
      break_time: Math.max(0, Math.round(breakMs / 1000)),
      added_time: Math.max(0, Math.round(extraMs / 1000)),
      interrupted,
      updated_at: new Date().toISOString(),
    };
    if (startAt) updates.start_time = startAt.toISOString();
    if (endAt) updates.end_time = endAt.toISOString();
    updates.total_seconds = Math.floor(durationMs / 1000);
    if (topicId) updates.topic_id = topicId;
    if (topicName) updates.topic_name = topicName;

    const { error } = await supabase
      .from('study_sessions')
      .update(unitsToDb(updates))
      .eq('id', sessionId)
      .eq('user_id', user.id);
    setSaving(false);
    if (error) {
      console.error('Failed to save session:', error);
    } else {
      onSaved?.();
    }
  };

  // no-op converter hook for clarity; kept to mirror existing schema expectations
  const unitsToDb = (u: any) => u;

  const handleDelete = () => setConfirmDeleteVisible(true);
  const confirmDelete = async () => {
    if (!user || !sessionId) return;
    setDeletePending(true);
    const { error } = await supabase
      .from('study_sessions')
      .delete()
      .eq('id', sessionId)
      .eq('user_id', user.id);
    setDeletePending(false);
    setConfirmDeleteVisible(false);
    if (error) { console.error('Failed to delete', error); return; }
    onDeleted?.();
  };

  const advancedId = 'session-advanced-time';
  const advancedOpen = expandedSection === advancedId;

  return (
    <div className="text-white">
      <ConfirmDialog
        isOpen={confirmDeleteVisible}
        onClose={() => setConfirmDeleteVisible(false)}
        onConfirm={confirmDelete}
        title="Delete Session"
        message="This will permanently delete this session. This action cannot be undone."
        confirmText={deletePending ? 'Deleting...' : 'Delete'}
      />

      {loading ? (
        <div className="border border-theme rounded-md p-8 bg-black-2">Loading...</div>
      ) : !data ? (
        <div className="border border-theme rounded-md p-8 bg-black-2">Session not found.</div>
      ) : (
        <div className="max-w-3xl mx-auto px-4 md:px-6 space-y-6">
          {/* Header with Back + Title */}
          <div className="flex items-center gap-3 mb-1">
            <CustomButton
              onClick={() => router.back()}
              aria-label="Go back"
              sx={{ minWidth: 0, p: 1, border: 'none', bgcolor: 'transparent', '&:hover': { bgcolor: 'rgba(206,171,177,0.08)', transform: 'none' } }}
            >
              <IconArrowLeft size={18} />
            </CustomButton>
            <div>
              <h2 className="text-2xl font-semibold">Session Editor{startAt ? ` ${formatDate(startAt)}` : ''}</h2>
              <p className="text-xs text-gray-400 mb-2">session id: {sessionId}</p>
            </div>
          </div>
          {/* Session Basics */}
          <SectionCard title="Session Basics">
            <CustomDropdown
              label="Topic"
              value={topicId || ''}
              onChange={(event) => {
                const selectEvent = event as SelectChangeEvent<string>;
                const id = selectEvent.target.value ?? '';
                setTopicId(id || null);
                const topicMatch = topics.find(
                  (topic) => String(topic.topic_id ?? topic.id) === String(id),
                );
                setTopicName(topicMatch?.name ?? '');
              }}
              options={[
                { value: '', label: 'No topic' },
                ...topics.map((topic: TopicRecord) => ({
                  value: topic.topic_id ?? topic.id,
                  label: topic.name ?? 'Untitled topic',
                })),
              ]}
              sx={{ minWidth: 260 }}
            />
            <div className="flex gap-4">
              <FormControlLabel
                control={
                  <CustomCheckbox
                    checked={pomodoro}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      setPomodoro(event.target.checked)
                    }
                  />
                }
                label="Pomodoro"
                sx={{ color: '#CEABB1' }}
              />
              <FormControlLabel
                control={
                  <CustomCheckbox
                    checked={interrupted}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      setInterrupted(event.target.checked)
                    }
                  />
                }
                label="Interrupted"
                sx={{ color: '#CEABB1' }}
              />
            </div>
          </SectionCard>

          {/* Time */}
          <SectionCard title="Time">
            <div className="text-2xl md:text-3xl font-medium tabular-nums">{formatHMS(durationMs)}</div>

            <div>
              <label htmlFor="duration-nudge" className="block text-sm mb-1 text-[#CEABB1]">Nudge duration (± minutes)</label>
                <CustomSlider
                  id="duration-nudge"
                  min={-30}
                  max={30}
                  step={1}
                  value={slider}
                  onChange={(_event: Event, val: number | number[]) => {
                    const next = Array.isArray(val) ? val[0] ?? slider : val;
                    setSlider(next);
                  }}
                  onChangeCommitted={(
                    _event: Event | React.SyntheticEvent<Element, Event>,
                    val: number | number[],
                  ) => {
                    const next = Array.isArray(val) ? val[0] ?? 0 : val;
                    if (next !== 0) {
                      setDuration(durationMs + next * 60_000);
                      setSlider(0);
                    }
                  }}
                />
              <div className="text-xs mt-1 text-[#CEABB1]">Current nudge: {slider}m (reverts to 0 on release)</div>
            </div>

            <div>
              <label htmlFor="custom-duration" className="block text-sm mb-1 text-[#CEABB1]"></label>
              <CustomTextField
                id="custom-duration"
                label="Custom Duration"
                value={durationInput}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                  setDurationInput(event.target.value);
                  setDurationError("");
                }}
                onBlur={() => {
                  const ms = parseDurationToMs(durationInput);
                  if (ms === null) { setDurationError("Invalid format. Use hh:mm or hh:mm:ss"); return; }
                  setDuration(ms);
                }}
                onKeyDown={(event: React.KeyboardEvent<HTMLInputElement>) => {
                  if (event.key === 'Enter') {
                    const ms = parseDurationToMs(durationInput);
                    if (ms === null) { setDurationError("Invalid format. Use hh:mm or hh:mm:ss"); return; }
                    setDuration(ms);
                  }
                }}
                error={Boolean(durationError)}
                helperText={durationError || 'Use hh:mm or hh:mm:ss'}
                sx={{ maxWidth: 260 }}
              />
            </div>
            <div>
              <CustomAccordion
                id={advancedId}
                title="Advanced time editing"
                expandedSection={expandedSection}
                setExpandedSection={setExpandedSection}
              >
                <div className="mt-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <CustomDateTimeField
                    label="Start time"
                    value={startAt ? startAt.toISOString() : null}
                    onChange={(v: any) => {
                      if (!v) return;
                      const d = dayjs(v).toDate();
                      setStartAt(d);
                      setLastTouched('start');
                    }}
                  />
                  <CustomDateTimeField
                    label="End time"
                    value={endAt ? endAt.toISOString() : null}
                    onChange={(v: any) => {
                      if (!v) return;
                      const d = dayjs(v).toDate();
                      setEndAt(d);
                      setLastTouched('end');
                    }}
                  />
                </div>
              </CustomAccordion>
            </div>

            <div className="text-sm text-neutral-300">
              Final total: {formatHM(computedTotalMs)} (Duration {formatHM(durationMs)} - Break {formatHM(breakMs)} + Extra {formatHM(extraMs)})
              {advancedOpen && startAt && endAt ? (
                <div className="mt-1">{formatDate(startAt)} {formatTime(startAt)} - {formatDate(endAt)} {formatTime(endAt)}</div>
              ) : null}
            </div>
          </SectionCard>

          {/* Adjustments */}
          <SectionCard title="Adjustments">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <CustomTextField
                label="Break (minutes)"
                type="number"
                value={Math.round(breakMs / 60000)}
                onChange={(e: any) => {
                  const m = parseInt(e.target.value || '0', 10);
                  setBreakMs(Math.max(0, m) * 60_000);
                }}
              />
              <CustomTextField
                label="Added Time (minutes)"
                type="number"
                value={Math.round(extraMs / 60000)}
                onChange={(e: any) => {
                  const m = parseInt(e.target.value || '0', 10);
                  setExtraMs(Math.max(0, m) * 60_000);
                }}
              />
            </div>
            {breakMs > durationMs && (
              <div className="text-xs text-red-300">Warning: Break exceeds duration.</div>
            )}
          </SectionCard>

          {/* Notes */}
          <SectionCard title="Edit Session Notes">
            <CustomTextField
              label="Notes"
              value={notes}
              onChange={(e: any) => setNotes(e.target.value)}
              multiline
              rows={4}
            />
          </SectionCard>

          {/* Actions */}
          <div className="grid grid-cols-2 md:grid-cols-[1fr_auto] items-center">
            <div>
              <CustomButton
                onClick={handleDelete}
                sx={{ height: 40, minWidth: 112, borderColor: '#ef4444', color: '#ef4444' }}
              >
                <IconTrash size={18} />
                <span className="ml-2">Delete</span>
              </CustomButton>
            </div>
            <div className="justify-self-end flex gap-2">
              <CustomButton onClick={() => router.back()} sx={{ height: 40, minWidth: 20 }}>
                Cancel
              </CustomButton>
              <CustomButton onClick={handleSave} disabled={saving} sx={{ height: 40, minWidth: 20, display: 'inline-flex', alignItems: 'center' }}>
                <IconDeviceFloppy size={18} />
                <span className="ml-2">{saving ? 'Saving...' : 'Save'}</span>
              </CustomButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


