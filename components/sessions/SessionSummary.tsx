"use client";

import Link from "next/link";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconChevronDown,
  IconClock,
  IconSparkles,
  IconTrophy,
  IconTrendingUp,
  IconX,
} from "@tabler/icons-react";
import { IconButton } from "@mui/material";
import { useAuth } from "@/lib/AuthContext";
import { fetchStreakData } from "@/lib/utils/fetching/streakFetchers";
import { markOnboardingStep } from "@/lib/services/onboardingProgress";
import { CustomTextField, CustomButton, OverlayPage, CustomSlider } from "@/components/ui";
import MentorPrompt from "@/components/ai/MentorPrompt";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { formatHumanDuration } from "@/lib/format";
import { getUserPlan } from "@/lib/utils/subscriptionUtils";
import QuickStartPresetForm, {
  type QuickStartPresetFormValues,
} from "@/components/dashboard/QuickStartPresetForm";
import { useQuickStartPresets } from "@/lib/hooks/dashboard/useQuickStartPresets";

type Nullable<T> = T | null;

const supabase = createBrowserSupabase();

interface TopicSummary {
  topic_id?: string;
  name?: string;
  theoretical?: number;
  practical?: number;
  problem_solving?: number;
  recent_practice?: number;
  knowledge_level?: number | string | null;
  [key: string]: unknown;
}

interface SessionStats {
  focusSeconds?: number;
  breakSeconds?: number;
  pausedSeconds?: number;
  pauseCount?: number | null;
  addedSeconds?: number;
  startTime?: string | null;
  endTime?: string | null;
  isPomodoroSession?: boolean;
  [key: string]: unknown;
}

export type SessionRestartIntent = {
  durationSec?: number | null;
  topicId?: string | null;
  topicName?: string | null;
};

const DEFAULT_KNOWLEDGE_LEVEL = 5;
const LEGACY_KNOWLEDGE_FIELDS = [
  "theoretical",
  "practical",
  "problem_solving",
  "recent_practice",
] as const;

const clampKnowledgeLevel = (value: number): number => {
  if (!Number.isFinite(value)) return DEFAULT_KNOWLEDGE_LEVEL;
  return Math.max(1, Math.min(10, Math.round(value)));
};

const deriveTopicKnowledgeLevel = (topic?: TopicSummary | null): number => {
  if (!topic) return DEFAULT_KNOWLEDGE_LEVEL;
  const directValue = topic.knowledge_level;
  if (typeof directValue === "number") {
    return clampKnowledgeLevel(directValue);
  }
  if (typeof directValue === "string") {
    const parsed = Number(directValue);
    if (Number.isFinite(parsed)) {
      return clampKnowledgeLevel(parsed);
    }
  }
  const legacyValues = LEGACY_KNOWLEDGE_FIELDS.map((field) => {
    const value = topic[field];
    return typeof value === "number" && Number.isFinite(value) ? value : null;
  }).filter((value): value is number => value !== null);
  if (legacyValues.length > 0) {
    const average = legacyValues.reduce((sum, value) => sum + value, 0) / legacyValues.length;
    return clampKnowledgeLevel(average);
  }
  return DEFAULT_KNOWLEDGE_LEVEL;
};

export interface SessionSummaryProps {
  isVisible: boolean;
  onClose: () => void;
  onStartNewSession: (intent?: SessionRestartIntent) => void;
  topic?: TopicSummary | null;
  sessionId?: string | null;
  sessionStats?: SessionStats | null;
  initialNotes?: string;
  onNotesSave?: (notes: string) => void;
  errorMessage?: string;
  isFinalizing?: boolean;
}

const coerceSeconds = (value: unknown): number => {
  if (value == null) return 0;
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, Math.floor(value));
  }
  if (typeof value === "string") {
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
  if (value && typeof value === "object") {
    const nested =
      (value as Record<string, unknown>).seconds ??
      (value as Record<string, unknown>).total_seconds ??
      (value as Record<string, unknown>).duration;
    if (nested != null) {
      return coerceSeconds(nested);
    }
  }
  return 0;
};

const statsHaveData = (stats?: SessionStats | null): boolean => {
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

const formatDurationCompact = (seconds: number) => {
  if (!Number.isFinite(seconds)) return "0m";
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) return `${hours}h`;
  return `${hours}h ${remainingMinutes}m`;
};

const AccordionSection: React.FC<{
  title: string;
  subtitle: string;
  isOpen: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}> = ({ title, subtitle, isOpen, onToggle, children }) => (
  <div className="border-t border-white/10 first:border-t-0 py-4">
    <button
      type="button"
      onClick={onToggle}
      className="flex w-full flex-col items-center gap-2 text-center sm:flex-row sm:justify-between sm:text-center"
    >
      <div className="w-full text-left">
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs text-white/60">{subtitle}</p>
      </div>
      <IconChevronDown
        size={18}
        className={`text-white/60 transition-transform ${isOpen ? "rotate-180" : ""
          }`}
      />
    </button>

    <AnimatePresence initial={false}>
      {isOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="overflow-hidden"
        >
          <div className="mt-4 space-y-4 text-left">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  </div>
);

const SessionSummary: React.FC<SessionSummaryProps> = ({
  isVisible,
  onClose,
  onStartNewSession,
  topic = null,
  sessionId = null,
  sessionStats = null,
  initialNotes = "",
  onNotesSave,
  errorMessage = "",
  isFinalizing = false,
}) => {
  const { user } = useAuth();
  const router = useRouter();
  const [showUpdate, setShowUpdate] = useState(false);
  const [knowledgeLevel, setKnowledgeLevel] = useState(() => deriveTopicKnowledgeLevel(topic));
  const [notes, setNotes] = useState(initialNotes);
  const [savingNotes, setSavingNotes] = useState(false);
  const [pendingNotes, setPendingNotes] = useState("");
  const [notesError, setNotesError] = useState("");
  const [notesSuccess, setNotesSuccess] = useState("");
  const notesFieldRef = useRef<HTMLTextAreaElement | null>(null);
  const [resolvedStats, setResolvedStats] = useState<Nullable<SessionStats>>(sessionStats);
  const [statsLoading, setStatsLoading] = useState(false);
  const [panels, setPanels] = useState({ notes: false, knowledge: false });
  const hasMarkedOnboardingRef = useRef(false);
  const [plan, setPlan] = useState<string>("free");
  const { createPreset, setPrimaryPreset } = useQuickStartPresets();
  const [isPresetModalOpen, setPresetModalOpen] = useState(false);
  const [presetSubmitting, setPresetSubmitting] = useState(false);
  const [presetInitialValues, setPresetInitialValues] = useState<Partial<QuickStartPresetFormValues> | null>(null);

  const [progressSnapshot, setProgressSnapshot] = useState<{
    totalSessions: number | null;
    totalSeconds: number | null;
    currentStreak: number | null;
    sameDayCount: number;
  }>({
    totalSessions: null,
    totalSeconds: null,
    currentStreak: null,
    sameDayCount: 0,
  });
  const [progressLoading, setProgressLoading] = useState(false);
  const confettiRef = useRef<typeof import("canvas-confetti").default | null>(null);

  const focusSeconds =
    resolvedStats?.focusSeconds ??
    sessionStats?.focusSeconds ??
    coerceSeconds((sessionStats as any)?.total_seconds ?? 0);
  const focusDuration = formatHumanDuration(focusSeconds ?? 0);

  const displayName =
    (user?.user_metadata?.username as string | undefined) ??
    user?.email ??
    "friend";
  const topicName = topic?.name;
  const isPro = plan === "pro";

  const handlePanelToggle = (panel: "notes" | "knowledge") =>
    setPanels((prev) => ({ ...prev, [panel]: !prev[panel] }));

  const handleOpenPresetModal = useCallback(() => {
    const durationMinutes = Math.max(1, Math.round((focusSeconds ?? 0) / 60) || 25);
    const topicId =
      (topic as any)?.topic_id ??
      (topic as any)?.id ??
      null;
    setPresetInitialValues({
      label: topicName ? `${topicName} flow` : "New study preset",
      durationMinutes,
      topicId,
      topicName: topicName ?? "",
      mode: (sessionStats as any)?.isPomodoroSession ? "pomodoro" : "custom",
      isFavorite: false,
      makePrimary: false,
    });
    setPresetModalOpen(true);
  }, [focusSeconds, sessionStats, topic, topicName]);

  const handlePresetModalSubmit = useCallback(
    async (values: QuickStartPresetFormValues) => {
      setPresetSubmitting(true);
      try {
        const created = await createPreset({
          label: values.label,
          durationMinutes: values.durationMinutes,
          topicId: values.topicId,
          topicName: values.topicName,
          mode: values.mode,
          notes: values.notes,
          isFavorite: values.isFavorite,
          makePrimary: values.makePrimary,
          metadata: { topicName: values.topicName, sourceSessionId: sessionId ?? null },
          source: "session",
        });
        if (created && values.makePrimary) {
          await setPrimaryPreset(created.id);
        }
        setPresetModalOpen(false);
      } catch (err) {
        throw err;
      } finally {
        setPresetSubmitting(false);
      }
    },
    [createPreset, setPrimaryPreset, sessionId],
  );

  useEffect(() => {
    if (!user) {
      setPlan("free");
      return;
    }
    let active = true;
    getUserPlan(user.id)
      .then((p) => {
        if (active) setPlan(p ?? "free");
      })
      .catch(() => {
        if (active) setPlan("free");
      });
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    if (!isVisible) return;
    let cancelled = false;
    let timeout: ReturnType<typeof setTimeout> | null = null;

    const runBurst = (confettiInstance: typeof import("canvas-confetti").default) => {
      const burst = (count: number, spread = 70) => {
        confettiInstance({
          particleCount: count,
          spread,
          origin: { y: 0.3 },
          scalar: 0.85,
        });
      };
      burst(70);
      timeout = setTimeout(() => burst(45, 110), 220);
    };

    const ensureConfetti = async () => {
      if (!confettiRef.current) {
        const confettiModule = await import("canvas-confetti");
        confettiRef.current = confettiModule.default;
      }
      if (!cancelled && confettiRef.current) {
        runBurst(confettiRef.current);
      }
    };

    void ensureConfetti();

    return () => {
      cancelled = true;
      if (timeout) clearTimeout(timeout);
    };
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) {
      setPresetModalOpen(false);
    }
  }, [isVisible]);

  const handleSaveKnowledge = async () => {
    if (!user || !topic?.topic_id) return;
    const { error } = await supabase
      .from("topics")
      .update({
        knowledge_level: knowledgeLevel,
        updated_at: new Date().toISOString(),
      })
      .eq("topic_id", topic.topic_id)
      .eq("user_id", user.id);
    if (!error) {
      setShowUpdate(false);
    } else {
      console.error("Failed to update topic knowledge:", error);
    }
  };

  useEffect(() => {
    setKnowledgeLevel(deriveTopicKnowledgeLevel(topic));
  }, [topic]);

  useEffect(() => {
    setNotes(initialNotes);
  }, [initialNotes]);

  useEffect(() => {
    setResolvedStats(sessionStats);
  }, [sessionStats]);

  useEffect(() => {
    if (isVisible) {
      setNotesError(errorMessage || "");
      setNotesSuccess("");
    }
  }, [isVisible, errorMessage]);

  useEffect(() => {
    if (!isVisible || !sessionId) {
      setStatsLoading(false);
      setProgressLoading(false);
      return;
    }
    if (statsHaveData(sessionStats) || statsHaveData(resolvedStats)) {
      setStatsLoading(false);
      setProgressLoading(false);
      return;
    }

    let cancelled = false;
    setStatsLoading(true);
    setProgressLoading(true);

    const loadMetrics = async () => {
      try {
        const timezone =
          typeof Intl !== "undefined"
            ? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC"
            : "UTC";
        const { data, error } = await supabase.rpc("get_session_metrics", {
          p_session_id: sessionId,
          p_timezone: timezone,
        });

        if (error) {
          console.error("Failed to load session metrics:", error);
          return;
        }
        if (!data || cancelled) return;

        setResolvedStats({
          focusSeconds: coerceSeconds(data.focus_seconds ?? 0),
          breakSeconds: coerceSeconds(data.break_seconds ?? 0),
          pausedSeconds: coerceSeconds(data.paused_seconds ?? 0),
          pauseCount:
            typeof data.pause_count === "number" ? data.pause_count : null,
          addedSeconds: coerceSeconds(data.added_seconds ?? 0),
          startTime: data.start_time ?? null,
          endTime: data.end_time ?? null,
          isPomodoroSession: Boolean(data.is_pomodoro),
        });
        const snapshot = data.progress_snapshot ?? {};
        setProgressSnapshot({
          totalSessions: Number(snapshot.totalSessions ?? 0),
          totalSeconds: Number(snapshot.totalSeconds ?? 0),
          currentStreak:
            snapshot.currentStreak !== undefined
              ? Number(snapshot.currentStreak)
              : null,
          sameDayCount: Number(snapshot.sameDayCount ?? 0),
        });
      } catch (err) {
        console.error("Failed to load session metrics:", err);
      } finally {
        if (!cancelled) {
          setStatsLoading(false);
          setProgressLoading(false);
        }
      }
    };

    void loadMetrics();

    return () => {
      cancelled = true;
    };
  }, [isVisible, sessionId, sessionStats, resolvedStats]);

  useEffect(() => {
    const persistNotes = async () => {
      if (!pendingNotes || !sessionId) return;
      const { error } = await supabase
        .from("study_sessions")
        .update({ notes: pendingNotes })
        .eq("id", sessionId);

      if (!error) {
        setNotes("");
        setPendingNotes("");
        setNotesSuccess("Notes saved to your session.");
        onNotesSave?.(pendingNotes);
      } else {
        console.error("Failed to save pending notes:", error);
        setNotesError("Failed to save notes. Please try again.");
      }
    };
    void persistNotes();
  }, [pendingNotes, sessionId, onNotesSave]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!isVisible) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isVisible]);

  useEffect(() => {
    hasMarkedOnboardingRef.current = false;
  }, [sessionId]);

  useEffect(() => {
    if (!user || !isVisible || !sessionId || hasMarkedOnboardingRef.current) return;
    hasMarkedOnboardingRef.current = true;
    const now = new Date().toISOString();
    void markOnboardingStep(user.id, "session", { completedAt: now });
    void markOnboardingStep(user.id, "stats", { completedAt: now });
    void fetchStreakData(user.id);
  }, [user, isVisible, sessionId]);

  useEffect(() => {
    if (!isVisible) {
      setProgressLoading(false);
    }
  }, [isVisible]);

  const handleSaveNotes = async () => {
    const currentNotes = notes;
    setNotesError("");
    setNotesSuccess("");

    if (!sessionId) {
      setPendingNotes(currentNotes);
      setNotesSuccess("We will save your notes once the session finishes syncing.");
      return;
    }

    setSavingNotes(true);
    const { error } = await supabase
      .from("study_sessions")
      .update({ notes: currentNotes })
      .eq("id", sessionId);
    setSavingNotes(false);
    if (!error) {
      setNotesSuccess("Notes saved to your session.");
      onNotesSave?.(currentNotes);
    } else {
      console.error("Failed to save notes:", error);
      setNotesError("Failed to save notes. Please try again.");
    }
  };

  const handleNotesChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setNotes(event.target.value);
  };

  const handleLogNotesClick = () => {
    setPanels((prev) => ({ ...prev, notes: true }));
    requestAnimationFrame(() => {
      if (notesFieldRef.current) {
        notesFieldRef.current.focus();
        notesFieldRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  };

  const handleViewStats = useCallback(() => {
    router.push("/dashboard#study-stats");
    onClose();
  }, [router, onClose]);

  const sessionTimeRange = useMemo(() => {
    if (!resolvedStats?.startTime || !resolvedStats?.endTime) return null;
    const formatter = new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
    return {
      start: formatter.format(new Date(resolvedStats.startTime)),
      end: formatter.format(new Date(resolvedStats.endTime)),
    };
  }, [resolvedStats]);

  const metrics = useMemo(() => {
    if (!resolvedStats) return [];
    const items = [
      { key: "focus", label: "Focus time", type: "duration" as const, value: resolvedStats.focusSeconds ?? 0 },
      { key: "break", label: "Break time", type: "duration" as const, value: resolvedStats.breakSeconds ?? 0 },
      { key: "paused", label: "Paused time", type: "duration" as const, value: resolvedStats.pausedSeconds ?? 0 },
      { key: "added", label: "Added time", type: "duration" as const, value: resolvedStats.addedSeconds ?? 0 },
      { key: "pauseCount", label: "Pause count", type: "count" as const, value: resolvedStats.pauseCount ?? 0 },
    ];

    return items
      .filter((metric) => {
        if (metric.key === "break" && !resolvedStats.isPomodoroSession) {
          return false;
        }
        if (metric.type === "duration") {
          return metric.key === "focus" || metric.value > 0;
        }
        return true;
      })
      .map((metric) => ({
        label: metric.label,
        value:
          metric.type === "duration"
            ? formatHumanDuration(metric.value ?? 0)
            : String(metric.value ?? 0),
      }));
  }, [resolvedStats]);

  const hasMetrics = metrics.length > 0;

  const progressItems = useMemo(() => {
    const totalSessions = progressSnapshot.totalSessions ?? 0;
    const totalSeconds = progressSnapshot.totalSeconds ?? 0;
    const currentStreak = progressSnapshot.currentStreak;

    const deltaSeconds = focusSeconds ?? 0;
    const streakDelta = progressSnapshot.sameDayCount <= 1 ? 1 : 0;
    const focusSharePercent =
      totalSeconds > 0 && deltaSeconds > 0 ? Math.min((deltaSeconds / totalSeconds) * 100, 100) : null;

    const items = [
      {
        key: "sessions",
        label: "Sessions logged",
        value: totalSessions,
        deltaLabel: "+1",
        formatter: (v: number) => Math.round(v).toLocaleString(),
        show: Number.isFinite(totalSessions) && totalSessions > 0,
      },
      {
        key: "focus",
        label: "Lifetime focus",
        value: totalSeconds,
        deltaLabel: deltaSeconds ? `+${formatDurationCompact(deltaSeconds)}` : null,
        formatter: (v: number) => formatDurationCompact(Math.round(v)),
        show: Number.isFinite(totalSeconds),
      },
      {
        key: "focusShare",
        label: "Session share",
        value: focusSharePercent ?? 0,
        deltaLabel: deltaSeconds ? `+${formatDurationCompact(deltaSeconds)}` : null,
        formatter: (v: number) => `${v.toFixed(1)}%`,
        show: focusSharePercent !== null,
      },
      {
        key: "streak",
        label: "Current streak",
        value: currentStreak ?? 0,
        deltaLabel: streakDelta === 1 ? "+1" : null,
        formatter: (v: number) => `${Math.round(v)} day${Math.round(v) === 1 ? "" : "s"}`,
        show: Number.isFinite(currentStreak ?? NaN) && (currentStreak ?? 0) > 0 && streakDelta === 1,
      },
    ];

    return items.filter((item) => item.show);
  }, [progressSnapshot, focusSeconds]);

  const upgradeBanner = isPro ? (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3">
      <span className="inline-flex items-center gap-2 text-sm text-white/80">
        <IconSparkles size={18} className="text-pink" />
        Use your AI mentor for session insights and reflections.
      </span>
      <CustomButton
        component={Link}
        href="/mentor"
        sx={{
          bgcolor: "transparent",
          color: "#CEABB1",
          borderColor: "#CEABB1",
          "&:hover": { bgcolor: "rgba(206,171,177,0.12)" },
        }}
      >
        Open AI mentor
      </CustomButton>
    </div>
  ) : (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-black/40 px-4 py-3">
      <span className="inline-flex items-center gap-2 text-sm text-white/80">
        <IconSparkles size={18} className="text-pink" />
        Upgrade to Pro for AI mentor insights on this session.
      </span>
      <CustomButton
        component={Link}
        href="/pricing"
        sx={{
          bgcolor: "transparent",
          color: "#CEABB1",
          borderColor: "#CEABB1",
          "&:hover": { bgcolor: "rgba(206,171,177,0.12)" },
        }}
      >
        Unlock Pro
      </CustomButton>
    </div>
  );

  return (
    <>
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
                    color: "white",
                    "&:hover": {
                      color: "pink",
                      transform: "scale(1.05)",
                      backgroundColor: "rgba(255, 255, 255, 0.08)",
                    },
                    transition: "all 0.2s ease-in-out",
                    position: "absolute",
                    top: 12,
                    right: 12,
                  }}
                  aria-label="Close summary"
                >
                  <IconX size={22} />
                </IconButton>

                <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-pink/15 via-black/60 to-black/85 p-6 sm:p-8">
                  <div className="relative flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
                    <div className="max-w-xl">
                      <h2 className="text-3xl font-semibold text-white sm:text-[32px]">
                        Great session, {displayName}!
                      </h2>
                      <p className="mt-2 text-sm text-white/70 sm:text-base">
                        You stayed focused for {focusDuration}
                        {topicName ? ` on ${topicName}` : ""}. Keep the momentum rolling.
                      </p>
                    </div>
                    <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-black/40 p-4 text-right sm:self-start">
                      <p className="text-xs font-semibold uppercase tracking-wide text-white/60">Next steps</p>
                      <p className="mt-1 text-sm text-white/70">Choose what you want to do with this session.</p>
                      <div className="mt-4 flex flex-wrap justify-end gap-2">
                        <CustomButton
                          onClick={handleViewStats}
                          sx={{
                            bgcolor: "var(--color-pink)",
                            color: "var(--color-black)",
                            borderColor: "var(--color-pink)",
                            fontWeight: 600,
                            "&:hover": { opacity: 0.9, bgcolor: "var(--color-pink)" },
                          }}
                        >
                          View today&apos;s stats
                        </CustomButton>
                        <CustomButton
                          onClick={() => {
                            const durationSec = coerceSeconds(
                              (sessionStats as any)?.focusSeconds ?? (sessionStats as any)?.total_seconds ?? 0
                            );
                            onStartNewSession({
                              durationSec,
                              topicId: (topic as any)?.topic_id ?? null,
                              topicName: (topic as any)?.name ?? null,
                            });
                          }}
                          sx={{
                            bgcolor: "white",
                            color: "#1A1A1A",
                            fontWeight: 600,
                            borderColor: "transparent",
                            "&:hover": { bgcolor: "white", opacity: 0.9 },
                          }}
                        >
                          Start new session
                        </CustomButton>
                      </div>
                      <div className="mt-2 flex flex-wrap justify-end gap-2">
                        <CustomButton
                          variant="outlined"
                          onClick={handleOpenPresetModal}
                          sx={{
                            borderColor: "#CEABB1",
                            color: "#CEABB1",
                            "&:hover": {
                              borderColor: "#CEABB1",
                              bgcolor: "rgba(206,171,177,0.12)",
                            },
                          }}
                        >
                          Save as preset
                        </CustomButton>
                      </div>
                    </div>
                  </div>
                  {upgradeBanner}
                </div>

                <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_1fr]">
                  <section className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-black/60 p-4 text-left sm:p-5">
                    <div>
                      <h3 className="text-lg font-semibold text-white">Session metrics</h3>
                      <p className="text-sm text-white/50">A quick recap of where your focus time went.</p>
                      {sessionTimeRange && (
                        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-sm text-white/80">
                          <IconClock size={16} />
                          <span>{sessionTimeRange.start}</span>
                          <IconArrowRight size={16} />
                          <span>{sessionTimeRange.end}</span>
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {metrics.map((metric) => (
                        <div
                          key={metric.label}
                          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5"
                        >
                          <p className="text-xs uppercase tracking-wide text-white/60">{metric.label}</p>
                          <p className="mt-1 text-lg font-semibold text-white">{metric.value}</p>
                        </div>
                      ))}
                    </div>
                    {!hasMetrics && (
                      <p className="text-sm text-white/50">
                        {statsLoading ? "Syncing your session metrics..." : "No metrics recorded for this session yet."}
                      </p>
                    )}
                  </section>

                  <section className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-black/60 p-4 text-left sm:p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg font-semibold text-white">Progress</h3>
                        <p className="text-sm text-white/50">
                          See how this sprint stacks on your journey.
                        </p>
                      </div>
                      <IconTrendingUp className="text-pink" size={22} />
                    </div>

                    {progressLoading && (
                      <p className="text-sm text-white/50">Crunching your numbers...</p>
                    )}

                    {!progressLoading && progressItems.length === 0 && (
                      <p className="text-sm text-white/50">
                        Keep logging sessions to build your progress story.
                      </p>
                    )}

                    {!progressLoading && progressItems.length > 0 && (
                      <div className="space-y-3">
                        {progressItems.map((item) => (
                          <div
                            key={item.key}
                            className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3"
                          >
                            <div>
                              <p className="text-xs uppercase tracking-wide text-white/60">{item.label}</p>
                              <span className="text-2xl font-semibold text-white">
                                {item.formatter(item.value ?? 0)}
                              </span>
                            </div>
                            {item.deltaLabel && (
                              <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-300">
                                {item.deltaLabel}
                                <IconArrowUpRight size={16} />
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>

                <section className="mt-6 rounded-2xl border border-white/10 bg-black/60 p-4 sm:p-5">
                  <AccordionSection
                    title="Session notes"
                    subtitle="Capture highlights while everything is fresh."
                    isOpen={panels.notes}
                    onToggle={() => handlePanelToggle("notes")}
                  >
                    <CustomTextField
                      label="Notes"
                      multiline
                      minRows={6}
                      value={notes}
                      onChange={handleNotesChange}
                      inputRef={notesFieldRef}
                    />
                    {notesError && <p className="text-sm text-red-400">{notesError}</p>}
                    {notesSuccess && <p className="text-sm text-emerald-400">{notesSuccess}</p>}
                    <div className="flex justify-end">
                      <CustomButton
                        variant="contained"
                        onClick={handleSaveNotes}
                        disabled={savingNotes}
                        sx={{ color: "white", bgcolor: "#CEABB1", "&:hover": { bgcolor: "#CEABB1", opacity: 0.9 } }}
                      >
                        {savingNotes ? "Saving..." : "Save notes"}
                      </CustomButton>
                    </div>
                    <MentorPrompt
                      text="Reflect with mentor"
                      mentorPromptKey="reflect_on_session"
                      mentorContext={{ sessionId, notes }}
                    />
                  </AccordionSection>

                  <AccordionSection
                    title="Knowledge follow-up"
                    subtitle="Update your mastery level if you'd like."
                    isOpen={panels.knowledge || showUpdate}
                    onToggle={() => {
                      handlePanelToggle("knowledge");
                      setShowUpdate((prev) => !prev);
                    }}
                  >
                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-medium text-white">Knowledge level</p>
                          <p className="text-xs text-white/60">1 = brand new · 10 = fluent confidence.</p>
                        </div>
                        <span className="text-sm font-semibold text-white/80">{knowledgeLevel}/10</span>
                      </div>
                      <CustomSlider
                        value={knowledgeLevel}
                        min={1}
                        max={10}
                        step={1}
                        onChange={(_, value) => {
                          const nextValue = Array.isArray(value) ? value[0] ?? knowledgeLevel : value;
                          if (typeof nextValue === "number") {
                            setKnowledgeLevel(clampKnowledgeLevel(nextValue));
                          }
                        }}
                        sx={{ mt: 3 }}
                      />
                    </div>
                    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                      <CustomButton variant="text" onClick={() => setShowUpdate(false)} sx={{ color: "white" }}>
                        Cancel
                      </CustomButton>
                      <CustomButton
                        variant="contained"
                        onClick={handleSaveKnowledge}
                        sx={{ color: "white", bgcolor: "#CEABB1", "&:hover": { bgcolor: "#CEABB1", opacity: 0.9 } }}
                      >
                        Save
                      </CustomButton>
                    </div>
                  </AccordionSection>
                </section>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <OverlayPage
        isOpen={isPresetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        title="Save this session as a preset"
      >
        <QuickStartPresetForm
          initialValues={presetInitialValues ?? undefined}
          isSubmitting={presetSubmitting}
          onSubmit={handlePresetModalSubmit}
          onCancel={() => setPresetModalOpen(false)}
        />
      </OverlayPage>
    </>
  );
};

export default SessionSummary;
