"use client";

import React, {
  Suspense,
  memo,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  type DragEndEvent,
  type DragStartEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  IconCalendar,
  IconChartHistogram,
  IconWriting,
} from "@tabler/icons-react";
import { useSessionEngine } from "@/lib/timer/context/SessionEngineProvider";
import MetricSlotList from "@/components/dashboard/metrics/MetricSlotList";
import Notification from "@/components/Notification";
import UserBadges from "@/components/dashboard/UserBadges";
import DiscordInviteButton from "@/components/DiscordInviteButton";
import type {
  FeedbackFormData,
  FeedbackValue,
} from "@/components/dashboard/UserOnboardingFeedbackModal";
import { PRESET_MENTOR_PROMPTS } from "@/lib/utils/mentorPrompts";
import { useOpenMentorWithPrompt } from "@/lib/useOpenMentorWithPrompt";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import useDashboardData from "@/lib/hooks/dashboard/useDashboardData";
import useOnboardingProgress from "@/lib/hooks/dashboard/useOnboardingProgress";
import QuickStartCard, { type QuickStartSuggestion } from "@/components/dashboard/QuickStartCard";
import { CustomBox, CustomContainer, CustomStack, CustomTypography } from "@/components/ui";
import WhatsNewPill from "@/components/dashboard/WhatsNewPill";
import CustomizationPanel from "@/components/customization/CustomizationPanel";
import DashboardZoneCard from "@/components/dashboard/DashboardZoneCard";
import {
  DASHBOARD_BLOCK_DEFAULTS,
  DASHBOARD_BLOCK_IDS,
  DASHBOARD_ZONE_DEFINITIONS,
  DASHBOARD_ZONE_IDS,
  DEFAULT_DASHBOARD_ZONE_ORDER,
  type DashboardZoneDensity,
  type DashboardZoneId,
  DASHBOARD_ALL_ZONE_IDS,
  resolveMetricSlots,
  filterMetricSlotsByType,
  getMetricSlotWidgetId,
  DASHBOARD_METRIC_SLOT_TYPES,
  type DashboardMetricSlotId,
  type MetricSlotConfig,
} from "@/components/customization/dashboard/dashboardConfig";
import {
  DASHBOARD_METRIC_KEYS,
  type DashboardMetricKey,
  type DashboardMetricValues,
} from "@/components/dashboard/metrics/catalog";
import {
  useCustomizationState,
  useCustomizationSurface,
  useCustomizationEditingState,
  useCustomizationSelectionState,
  useCustomizableBlock,
} from "@/lib/CustomizationModeContext";
import { useCommunityStudyTime } from "@/lib/hooks/dashboard/useCommunityStudyTime";
import { useStudyStatsData } from "@/lib/hooks/dashboard/useStudyStatsData";
import { formatHoursMinutes } from "@/lib/utils/time";
import type { DashboardInsights } from "@/lib/utils/fetching/dashboardInsights";
import type { DashboardDataPayload } from "@/lib/server/dashboard/loadDashboardData";
import type {
  PersistedSurfaceMap,
  QuickStartHydration,
  QuickStartSeed,
  UserSettingsHydration,
} from "@/lib/types/dashboard";
import type { NormalizedOnboardingProgress, OnboardingStep } from "@/lib/types/onboarding";
import type { StepPayload } from "@/lib/services/onboardingProgress";
import { useDemoData } from "@/lib/demo/DemoDataContext";

const supabase = createBrowserSupabase();
const HabitsCard = dynamic(() => import("@/components/dashboard/HabitsCard"), {
  ssr: false,
});
const UserOnboardingFeedbackModal = dynamic(
  () => import("@/components/dashboard/UserOnboardingFeedbackModal"),
  { ssr: false },
);
const OnboardingJourneyOverlay = dynamic(
  () => import("@/components/dashboard/OnboardingJourneyOverlay"),
  { ssr: false },
);
const OnboardingPlaceholderCard = dynamic(
  () => import("@/components/dashboard/OnboardingPlaceholderCard"),
  { ssr: false },
);
const OnboardingGate = dynamic(() => import("@/components/dashboard/OnboardingGate"), {
  ssr: false,
});

const CalendarFallback = () => (
  <div className="flex min-h-[320px] w-full items-center justify-center rounded-3xl border border-white/5 bg-white/5 text-sm text-white/60">
    Loading calendar…
  </div>
);

const StreakFallback = () => (
  <div className="flex min-h-[220px] w-full items-center justify-center rounded-3xl border border-white/5 bg-white/5 text-sm text-white/60">
    Loading streaks…
  </div>
);

const HeroSkeleton = () => (
  <CustomBox
    bordered
    sx={{
      p: { xs: 2.5, md: 3 },
      minHeight: { xs: 200, md: 220 },
      display: "flex",
      flexDirection: { xs: "column", lg: "row" },
      alignItems: "stretch",
      gap: 2,
    }}
  >
    <div className="flex flex-1 flex-col justify-between gap-4 rounded-3xl border border-white/5 bg-white/5 p-4">
      <div className="h-4 w-24 animate-pulse rounded-full bg-white/10" />
      <div className="h-10 w-3/4 animate-pulse rounded-full bg-white/10" />
      <div className="h-6 w-1/3 animate-pulse rounded-full bg-white/5" />
    </div>
    <div className="grid flex-1 grid-cols-2 gap-3">
      {Array.from({ length: 4 }).map((_, index) => (
        <div key={`hero-skeleton-${index}`} className="rounded-3xl border border-white/5 bg-white/5 p-4">
          <div className="mb-3 h-3 w-1/2 animate-pulse rounded-full bg-white/10" />
          <div className="h-6 w-3/4 animate-pulse rounded-full bg-white/20" />
        </div>
      ))}
    </div>
  </CustomBox>
);

type HeroZoneProps = {
  totalSecondsWithSession: number;
  heroMetricSlots: MetricSlotConfig[];
  metricValues: DashboardMetricValues;
  metricLoadingState: Partial<Record<DashboardMetricKey, boolean>>;
  isDashboardEditing: boolean;
  selectedMetricSlotId: DashboardMetricSlotId | null;
  handleMetricSlotSelect: (id: DashboardMetricSlotId) => void;
  handleHeroSlotReorder: (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) => void;
};

type StudyDay = DashboardDataPayload["studyData"][number];

const HeroZoneContent = memo(
  ({
    totalSecondsWithSession,
    heroMetricSlots,
    metricValues,
    metricLoadingState,
    isDashboardEditing,
    selectedMetricSlotId,
    handleMetricSlotSelect,
    handleHeroSlotReorder,
  }: HeroZoneProps) => (
    <Suspense fallback={<HeroSkeleton />}>
      <CustomBox
        bordered
        sx={{
          p: { xs: 2.5, md: 3 },
          minHeight: { xs: 200, md: 220 },
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 2,
        }}
      >
        <MomentumDisplay
          totalSeconds={totalSecondsWithSession}
        />
        <MetricSlotList
          slots={heroMetricSlots}
          metricValues={metricValues}
          metricLoading={metricLoadingState}
          isEditing={isDashboardEditing}
          selectedSlotId={selectedMetricSlotId}
          onSelectSlot={handleMetricSlotSelect}
          onReorder={handleHeroSlotReorder}
          variant="hero"
          orientation="horizontal"
        />
      </CustomBox>
    </Suspense>
  ),
);
HeroZoneContent.displayName = "HeroZoneContent";

type QuickStartZoneProps = {
  density: DashboardZoneDensity;
  topicUnlocked: boolean;
  quickSuggestion: QuickStartSuggestion | null;
  isQuickSuggestionLoading: boolean;
  refreshQuickSuggestion: () => Promise<void>;
  quickStartHydration: {
    presets: QuickStartHydration["presets"];
    autoStart: QuickStartHydration["autoStart"];
  };
  quickMetricSlots: MetricSlotConfig[];
  metricValues: DashboardMetricValues;
  metricLoadingState: Partial<Record<DashboardMetricKey, boolean>>;
  isDashboardEditing: boolean;
  selectedMetricSlotId: DashboardMetricSlotId | null;
  handleMetricSlotSelect: (slotId: DashboardMetricSlotId) => void;
  handleQuickSlotReorder: (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) => void;
  renderQuickStartPlaceholder: () => React.ReactNode;
  disableAnimations: boolean;
  showQuickStartCard?: boolean;
  showQuickMetrics?: boolean;
};

type ZoneCardEntry = {
  id: DashboardZoneId;
  density: DashboardZoneDensity;
  content: ReactNode;
};

const QuickStartZoneContent = memo(
  ({
    density,
    topicUnlocked,
    quickSuggestion,
    isQuickSuggestionLoading,
    refreshQuickSuggestion,
    quickStartHydration,
    quickMetricSlots,
    metricValues,
    metricLoadingState,
    isDashboardEditing,
    selectedMetricSlotId,
    handleMetricSlotSelect,
    handleQuickSlotReorder,
    renderQuickStartPlaceholder,
    disableAnimations,
    showQuickStartCard = true,
    showQuickMetrics = true,
  }: QuickStartZoneProps) => {
    if (!showQuickStartCard && !showQuickMetrics) {
      return null;
    }
    const primarySpacing = density === "compact" ? { xs: 1.5, md: 2 } : { xs: 2, md: 3 };
    const metricsSpacing = density === "compact" ? 1.5 : 2;
    return (
      <OnboardingGate
        className="w-full"
        unlocked={topicUnlocked}
        placeholder={renderQuickStartPlaceholder()}
        contentStyle={{ display: "flex", flexDirection: "column", flex: 1, height: "100%" }}
        disableAnimations={disableAnimations}
      >
        <CustomStack direction={{ xs: "column", lg: "row" }} spacing={primarySpacing} alignItems="stretch">
          {showQuickStartCard ? (
            <CustomStack spacing={0} sx={{ flex: { lg: 0.6 }, width: "100%" }}>
              <div style={{ display: "flex", flex: 1 }}>
                <QuickStartCard
                  suggestion={quickSuggestion}
                  loadingSuggestion={isQuickSuggestionLoading}
                  onRefreshSuggestion={refreshQuickSuggestion}
                  initialPresets={quickStartHydration.presets}
                  initialAutoStart={quickStartHydration.autoStart}
                />
              </div>
            </CustomStack>
          ) : null}
          {showQuickMetrics ? (
            <CustomStack
              spacing={metricsSpacing}
              sx={{ flex: { lg: showQuickStartCard ? 0.4 : 1 }, width: "100%" }}
            >
              <MetricSlotList
                slots={quickMetricSlots}
                metricValues={metricValues}
                metricLoading={metricLoadingState}
                isEditing={isDashboardEditing}
                selectedSlotId={selectedMetricSlotId}
                onSelectSlot={handleMetricSlotSelect}
                onReorder={handleQuickSlotReorder}
                variant="summary"
                orientation="vertical"
                className="w-full"
              />
            </CustomStack>
          ) : null}
        </CustomStack>
      </OnboardingGate>
    );
  },
);
QuickStartZoneContent.displayName = "QuickStartZoneContent";
const HabitsFallback = () => (
  <div className="h-64 w-full animate-pulse rounded-3xl border border-white/5 bg-white/5" />
);

const StudyCalendar = dynamic(() => import("@/components/dashboard/StudyCalendar"), {
  ssr: false,
});

type StudyStreakProps = {
  currentStreak?: number;
  longestStreak?: number;
  streakHistory?: Array<Record<string, unknown>>;
  plan?: string;
  freezeSummary?: Record<string, unknown> | null;
};

const StudyStreak = dynamic(() => import("@/components/dashboard/StudyStreak"), {
  ssr: false,
}) as React.ComponentType<StudyStreakProps>;

const MomentumDisplay = dynamic(() => import("@/components/dashboard/MomentumDisplay"), {
  ssr: false,
});

const useLazyZoneVisibility = () => {
  const observerRef = useRef<IntersectionObserver | null>(null);
  const [visible, setVisible] = useState(false);

  const targetRef = useCallback(
    (node: HTMLElement | null) => {
      if (observerRef.current) {
        observerRef.current.disconnect();
        observerRef.current = null;
      }
      if (!node) return;
      if (
        visible ||
        typeof window === "undefined" ||
        typeof IntersectionObserver === "undefined"
      ) {
        setVisible(true);
        return;
      }

      observerRef.current = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setVisible(true);
              observerRef.current?.disconnect();
              observerRef.current = null;
            }
          });
        },
        { rootMargin: "0px 0px 200px 0px", threshold: 0.15 },
      );

      observerRef.current.observe(node);
    },
    [visible],
  );

  useEffect(() => () => observerRef.current?.disconnect(), []);

  return { visible, targetRef } as const;
};

const DashboardCustomizationPanelContent = dynamic(
  () => import("@/components/dashboard/DashboardCustomizationPanel"),
  {
    loading: () => <div className="p-4 text-sm text-white/60">Loading controls…</div>,
    ssr: false,
  },
) as React.ComponentType & { preload?: () => void };

type DashboardClientProps = {
  initialDashboardData?: DashboardDataPayload | null;
  initialStudyInsights?: DashboardInsights | null;
  initialUserSettings?: UserSettingsHydration | null;
  initialCustomizations?: PersistedSurfaceMap | null;
  initialQuickStart?: QuickStartHydration | null;
  initialOnboarding?: NormalizedOnboardingProgress | null;
};

const nyficNewsItems = [
  {
    title: "What's New: Customization Era",
    description: "Dive into the rebuilt dashboard, session sidebar, new keybinds, and topic overhaul.",
    href: "/blog/development#whats-new-customization-era",
    date: "Dec 2025",
  },
];

const getZoneWidgetId = (zoneId: DashboardZoneId) => `dashboard-zone:${zoneId}`;

const normalizeZoneOrder = (order?: DashboardZoneId[]) => {
  const base = order && order.length > 0 ? order : DEFAULT_DASHBOARD_ZONE_ORDER;
  const filtered = base.filter((zoneId): zoneId is DashboardZoneId =>
    DASHBOARD_ALL_ZONE_IDS.includes(zoneId),
  );
  const missing = DASHBOARD_ALL_ZONE_IDS.filter((zoneId) => !filtered.includes(zoneId));
  return [...filtered, ...missing];
};

const resolveZoneVisibility = (visibility?: Record<DashboardZoneId, boolean>) => {
  const map: Record<DashboardZoneId, boolean> = {} as Record<DashboardZoneId, boolean>;
  DASHBOARD_ALL_ZONE_IDS.forEach((zoneId) => {
    map[zoneId] = visibility?.[zoneId] ?? true;
  });
  return map;
};

const resolveZoneDensity = (density?: Record<DashboardZoneId, DashboardZoneDensity>) => {
  const map: Record<DashboardZoneId, DashboardZoneDensity> = {} as Record<
    DashboardZoneId,
    DashboardZoneDensity
  >;
  DASHBOARD_ALL_ZONE_IDS.forEach((zoneId) => {
    map[zoneId] = density?.[zoneId] ?? "comfortable";
  });
  return map;
};

const buildQuickStartSuggestion = (seed: QuickStartSeed | null): QuickStartSuggestion | null => {
  if (!seed) return null;
  const topicId = seed.top_topic_id ?? seed.last_topic_id ?? null;
  const topicName = seed.top_topic_name ?? seed.last_topic_name ?? null;
  const resolvedSeconds = Math.max(Number(seed.last_total_seconds ?? 0), 1_500);
  const durationMinutes = Math.max(5, Math.round(resolvedSeconds / 60));
  const hasTopic = Boolean(topicId || topicName);
  const reason = seed.top_topic_id
    ? "Based on your last week"
    : topicName
      ? "Based on your recent session"
      : "Fresh recommendation";
  return {
    id: `seed-${topicId ?? "default"}`,
    label: hasTopic && topicName ? `Continue ${topicName}` : "Recommended time",
    durationMinutes,
    topicId: hasTopic ? topicId : null,
    topicName: hasTopic ? topicName : null,
    reason,
  };
};

const DashboardClient: React.FC<DashboardClientProps> = ({
  initialDashboardData = null,
  initialStudyInsights = null,
  initialUserSettings = null,
  initialCustomizations = null,
  initialQuickStart = null,
  initialOnboarding = null,
}) => {
  const router = useRouter();
  const demoData = useDemoData();
  const hideQuickStartZone = demoData?.features?.dashboard?.showQuickStartZone === false;
  const showQuickStartCard =
    !hideQuickStartZone && demoData?.features?.dashboard?.showQuickStartCard !== false;
  const showQuickStartMetrics =
    !hideQuickStartZone && demoData?.features?.dashboard?.showQuickStartMetrics !== false;
  const allowDashboardCustomization =
    demoData?.features?.dashboard?.allowCustomization !== false;
  const allowUnauthenticatedBlocks =
    demoData?.features?.dashboard?.allowUnauthenticatedBlocks === true;
  const demoStudyStats = demoData?.dashboardInsights?.studyStats ?? null;
  const [hasInteracted, setHasInteracted] = useState(false);
  useEffect(() => {
    if (hasInteracted) return;
    const handleInteraction = () => setHasInteracted(true);
    window.addEventListener("pointerdown", handleInteraction);
    window.addEventListener("keydown", handleInteraction);
    return () => {
      window.removeEventListener("pointerdown", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
    };
  }, [hasInteracted]);
  const disableOnboardingAnimations = !hasInteracted;
  const {
    user,
    totalStudyTime,
    totalSessions,
    totalTopics,
    studyData,
    currentStreak,
    longestStreak,
    streakHistory,
    freezeSummary,
    plan,
    todayStudyTime,
    quickStartSeed,
  } = useDashboardData(initialDashboardData);

  const {
    state: engineState,
    formatTime,
    elapsedStudySeconds,
    isCountingStudySeconds,
  } = useSessionEngine();
  const { communitySeconds, loading: communityLoading } = useCommunityStudyTime();

  const {
    loading: onboardingLoading,
    progress,
    completeStep,
    completeSteps,
    markReminder,
    markPrompted,
  } = useOnboardingProgress(user ?? null, initialOnboarding);

  const [zoneLayout, setZoneLayout] = useCustomizableBlock(
    DASHBOARD_BLOCK_IDS.layout,
    "dashboard",
    DASHBOARD_BLOCK_DEFAULTS[DASHBOARD_BLOCK_IDS.layout],
  );
  const [metricSlotsBlock, setMetricSlotsBlock] = useCustomizableBlock(
    DASHBOARD_BLOCK_IDS.metricSlots,
    "dashboard",
    DASHBOARD_BLOCK_DEFAULTS[DASHBOARD_BLOCK_IDS.metricSlots],
  );
  const deferredMetricSlots = useDeferredValue(metricSlotsBlock.slots ?? []);
  const resolvedMetricSlots = useMemo(
    () => resolveMetricSlots(deferredMetricSlots),
    [deferredMetricSlots],
  );
  const heroMetricSlots = useMemo(
    () =>
      filterMetricSlotsByType(resolvedMetricSlots, DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP),
    [resolvedMetricSlots],
  );
  const quickMetricSlots = useMemo(
    () =>
      filterMetricSlotsByType(resolvedMetricSlots, DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS),
    [resolvedMetricSlots],
  );
  const calendarMetricSlots = useMemo(
    () =>
      filterMetricSlotsByType(resolvedMetricSlots, DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY),
    [resolvedMetricSlots],
  );
  const habitsMetricSlots = useMemo(
    () =>
      filterMetricSlotsByType(resolvedMetricSlots, DASHBOARD_METRIC_SLOT_TYPES.HABITS),
    [resolvedMetricSlots],
  );
  const { selectWidget, primePersistedSurfaces } = useCustomizationState();
  const { isEditing, activeSurfaceId } = useCustomizationEditingState();
  const { selectedWidgetId } = useCustomizationSelectionState();
  const isDashboardEditing =
    allowDashboardCustomization && isEditing && activeSurfaceId === "dashboard";
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const [activeZoneId, setActiveZoneId] = useState<DashboardZoneId | null>(null);
  const [, startDashboardTransition] = useTransition();
  useEffect(() => {
    if (!isDashboardEditing) {
      setActiveZoneId(null);
    }
  }, [isDashboardEditing]);

  const normalizedZoneOrder = useMemo(
    () => normalizeZoneOrder(zoneLayout.order),
    [zoneLayout.order],
  );
  useEffect(() => {
    if (!allowDashboardCustomization) return;
    if (hasPrimedCustomizationsRef.current) return;
    if (!initialCustomizations || Object.keys(initialCustomizations).length === 0) return;
    primePersistedSurfaces(initialCustomizations);
    hasPrimedCustomizationsRef.current = true;
  }, [allowDashboardCustomization, initialCustomizations, primePersistedSurfaces]);
  const zoneVisibility = useMemo(
    () => resolveZoneVisibility(zoneLayout.visibility),
    [zoneLayout.visibility],
  );
  const zoneDensityMap = useMemo(
    () => resolveZoneDensity(zoneLayout.density),
    [zoneLayout.density],
  );
  const visibleZoneIds = useMemo(
    () =>
      normalizedZoneOrder.filter((zoneId) => {
        if (zoneId === DASHBOARD_ZONE_IDS.quickStart && hideQuickStartZone) {
          return false;
        }
        return zoneVisibility[zoneId] !== false;
      }),
    [normalizedZoneOrder, zoneVisibility, hideQuickStartZone],
  );

  const handleZoneDragStart = useCallback(
    (event: DragStartEvent) => {
      if (!isDashboardEditing) return;
      if (typeof performance !== "undefined" && performance.mark) {
        performance.mark("dashboard-zone-drag-start");
      }
      setActiveZoneId(event.active.id as DashboardZoneId);
    },
    [isDashboardEditing],
  );
  const handleZoneDragEnd = useCallback(
    (event: DragEndEvent) => {
      if (!isDashboardEditing) {
        setActiveZoneId(null);
        return;
      }
      if (typeof performance !== "undefined" && performance.mark) {
        performance.mark("dashboard-zone-drag-end");
        if ('measure' in performance) {
          performance.measure("dashboard-zone-drag", "dashboard-zone-drag-start", "dashboard-zone-drag-end");
        }
      }
      const { active, over } = event;
      if (!over || active.id === over.id) {
        setActiveZoneId(null);
        return;
      }
      const currentOrder = normalizeZoneOrder(zoneLayout.order);
      const oldIndex = currentOrder.indexOf(active.id as DashboardZoneId);
      const newIndex = currentOrder.indexOf(over.id as DashboardZoneId);
      if (oldIndex < 0 || newIndex < 0) {
        setActiveZoneId(null);
        return;
      }
      const nextOrder = arrayMove(currentOrder, oldIndex, newIndex);
      startDashboardTransition(() => {
        setZoneLayout({
          order: nextOrder,
          presetId: null,
        });
      });
      setActiveZoneId(null);
    },
    [isDashboardEditing, zoneLayout.order, setZoneLayout],
  );
  const handleZoneDragCancel = useCallback(() => {
    setActiveZoneId(null);
  }, []);

  const dashboardRef = useRef<HTMLDivElement | null>(null);
  const statsSectionRef = useRef<HTMLDivElement | null>(null);
  const hasPromptedFeedbackRef = useRef<boolean>(false);
  const hasPrimedCustomizationsRef = useRef<boolean>(false);
  const onboardingStepGateRef = useRef<Record<OnboardingStep, boolean>>({
    feedback: false,
    topic: false,
    session: false,
    stats: false,
  });
  const calendarZoneVisibility = useLazyZoneVisibility();
  const streakZoneVisibility = useLazyZoneVisibility();
  const habitsZoneVisibility = useLazyZoneVisibility();
  const calendarZoneVisible = calendarZoneVisibility.visible;
  const calendarZoneTargetRef = calendarZoneVisibility.targetRef;
  const streakZoneVisible = streakZoneVisibility.visible;
  const streakZoneTargetRef = streakZoneVisibility.targetRef;
  const habitsZoneVisible = habitsZoneVisibility.visible;
  const habitsZoneTargetRef = habitsZoneVisibility.targetRef;

  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const dashboardReferenceDate = useMemo(() => new Date(), []);
  const {
    stats: studyStats,
    loading: studyStatsLoading,
  } = useStudyStatsData(user?.id ?? null, dashboardReferenceDate, initialStudyInsights);
  const {
    stats: calendarStats,
    loading: calendarStatsLoading,
  } = useStudyStatsData(
    user?.id ?? null,
    currentDate,
    user ? null : initialStudyInsights,
  );
  const resolvedStudyStats = studyStats ?? demoStudyStats;
  const resolvedCalendarStats = calendarStats ?? demoStudyStats;
  const [isFeedbackModalOpen, setFeedbackModalOpen] = useState<boolean>(false);
  const [feedbackError, setFeedbackError] = useState<string>("");
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState<boolean>(false);

  const username = (user?.user_metadata?.username as string | undefined) ?? "there";
  const showDiscordInvite = plan === "pro";

  const time = engineState.remaining;
  const isRunning = engineState.running;
  const isBreak = engineState.phase === "short_break" || engineState.phase === "long_break";
  const activeSessionStudyTime = isCountingStudySeconds ? elapsedStudySeconds : 0;
  const totalSecondsWithSession = totalStudyTime + activeSessionStudyTime;
  const todaySecondsWithSession = todayStudyTime + activeSessionStudyTime;
  const weeklySeconds = useMemo(() => {
    if (!Array.isArray(studyData) || studyData.length === 0) return 0;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 6);
    const cutoffTime = cutoff.setHours(0, 0, 0, 0);
    return studyData.reduce((sum, day) => {
      const dayTime = new Date(day.date).setHours(0, 0, 0, 0);
      if (Number.isNaN(dayTime)) return sum;
      if (dayTime >= cutoffTime) {
        return sum + Math.max(0, Number(day.total_seconds) || 0);
      }
      return sum;
    }, 0);
  }, [studyData]);
  const activeFocusContribution = isRunning && !isBreak ? activeSessionStudyTime : 0;
  const communitySecondsWithSession = communitySeconds + activeFocusContribution;

  const initialFeedbackAnswer = (progress.steps.feedback.answerOption ?? "") as FeedbackValue | "";
  const initialFeedbackOther = progress.steps.feedback.otherText ?? "";
  const remindCount = progress.steps.feedback.remindCount;
  const lifetimeStudyHours = useMemo(() => {
    if (typeof resolvedStudyStats?.totalHours === "number") {
      return resolvedStudyStats.totalHours;
    }
    return totalStudyTime / 3_600;
  }, [resolvedStudyStats?.totalHours, totalStudyTime]);
  const calendarMetricValues = useMemo<DashboardMetricValues>(() => {
    const stats = resolvedCalendarStats;
    if (!stats) return {};
    const bestDay =
      stats.monthBestDay && stats.monthBestDay.date
        ? `${new Date(stats.monthBestDay.date).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        })} • ${formatHoursMinutes((stats.monthBestDay.seconds ?? 0) / 3_600)}`
        : "—";
    return {
      [DASHBOARD_METRIC_KEYS.MONTH_TOP_TOPIC]: stats.monthTopTopic ?? "—",
      [DASHBOARD_METRIC_KEYS.MONTH_TOTAL_TIME]: stats.monthTotalSeconds ?? 0,
      [DASHBOARD_METRIC_KEYS.MONTH_SESSION_COUNT]: stats.monthSessionCount ?? 0,
      [DASHBOARD_METRIC_KEYS.MONTH_ACTIVE_DAYS]: stats.monthActiveDays ?? 0,
      [DASHBOARD_METRIC_KEYS.MONTH_AVG_SESSION_LENGTH]:
        stats.monthAvgSessionSeconds ?? 0,
      [DASHBOARD_METRIC_KEYS.MONTH_FOCUS_QUALITY]: stats.monthFocusQuality ?? null,
      [DASHBOARD_METRIC_KEYS.MONTH_BEST_DAY]: bestDay,
    };
  }, [resolvedCalendarStats]);

  const baseMetricValues = useMemo<DashboardMetricValues>(() => {
    const values: DashboardMetricValues = {
      [DASHBOARD_METRIC_KEYS.STREAK_DAYS]: currentStreak ?? 0,
      [DASHBOARD_METRIC_KEYS.TODAY_TIME]: todaySecondsWithSession,
      [DASHBOARD_METRIC_KEYS.TOTAL_SESSIONS]: totalSessions,
      [DASHBOARD_METRIC_KEYS.BEST_STREAK]: longestStreak ?? 0,
      [DASHBOARD_METRIC_KEYS.WEEK_TOTAL_TIME]: weeklySeconds,
      [DASHBOARD_METRIC_KEYS.COMMUNITY_HOURS]: communitySecondsWithSession,
    };
    const safeHours = Math.max(0, lifetimeStudyHours);
    const computedLevel = Math.floor(safeHours / 10) + 1;
    const hoursIntoLevel = safeHours % 10;
    const levelProgress = safeHours > 0 ? hoursIntoLevel / 10 : 0;
    const remainingHours = Math.max(0, 10 - hoursIntoLevel);
    values[DASHBOARD_METRIC_KEYS.LEVEL] = {
      level: computedLevel,
      progress: levelProgress,
      remainingHours,
    };
    if (resolvedStudyStats) {
      values[DASHBOARD_METRIC_KEYS.FOCUS_QUALITY] = resolvedStudyStats.weekFocusAvg;
      values[DASHBOARD_METRIC_KEYS.AVERAGE_SESSION_LENGTH] =
        (resolvedStudyStats.avgSessionHours ?? 0) * 3_600;
      values[DASHBOARD_METRIC_KEYS.AVERAGE_DAILY_TIME] =
        (resolvedStudyStats.avgDailyHours ?? 0) * 3_600;
      if (resolvedStudyStats.topTopicWeek) {
        values[DASHBOARD_METRIC_KEYS.WEEK_TOP_TOPIC] = resolvedStudyStats.topTopicWeek;
      }
      if (Array.isArray(resolvedStudyStats.weekdayTotals) && resolvedStudyStats.weekdayTotals.length) {
        const maxValue = Math.max(...resolvedStudyStats.weekdayTotals);
        const dayIndex = resolvedStudyStats.weekdayTotals.findIndex((total) => total === maxValue);
        values[DASHBOARD_METRIC_KEYS.MOST_PRODUCTIVE_DAY] =
          maxValue > 0 && dayIndex >= 0 ? dayIndex : null;
      }
      if (Array.isArray(resolvedStudyStats.hourlyTotals) && resolvedStudyStats.hourlyTotals.length) {
        const maxHourValue = Math.max(...resolvedStudyStats.hourlyTotals);
        const hourIndex = resolvedStudyStats.hourlyTotals.findIndex((total) => total === maxHourValue);
        values[DASHBOARD_METRIC_KEYS.PEAK_STUDY_HOUR] =
          maxHourValue > 0 && hourIndex >= 0 ? hourIndex : null;
      }
    }
    return values;
  }, [
    communitySecondsWithSession,
    currentStreak,
    longestStreak,
    lifetimeStudyHours,
    resolvedStudyStats,
    todaySecondsWithSession,
    totalSessions,
    weeklySeconds,
  ]);
  const metricValues = baseMetricValues;
  const metricLoadingState = useMemo(() => {
    const map: Partial<Record<DashboardMetricKey, boolean>> = {};
    if (communityLoading) {
      map[DASHBOARD_METRIC_KEYS.COMMUNITY_HOURS] = true;
    }
    if (studyStatsLoading) {
      [
        DASHBOARD_METRIC_KEYS.FOCUS_QUALITY,
        DASHBOARD_METRIC_KEYS.AVERAGE_SESSION_LENGTH,
        DASHBOARD_METRIC_KEYS.MOST_PRODUCTIVE_DAY,
        DASHBOARD_METRIC_KEYS.PEAK_STUDY_HOUR,
        DASHBOARD_METRIC_KEYS.AVERAGE_DAILY_TIME,
        DASHBOARD_METRIC_KEYS.WEEK_TOP_TOPIC,
      ].forEach((key) => {
        map[key] = true;
      });
    }
    return map;
  }, [communityLoading, studyStatsLoading]);
  const calendarMetricLoading = useMemo(() => {
    if (!calendarStatsLoading) return {};
    const map: Partial<Record<DashboardMetricKey, boolean>> = {};
    calendarMetricSlots.forEach((slot) => {
      map[slot.metricKey] = true;
    });
    return map;
  }, [calendarStatsLoading, calendarMetricSlots]);
  const selectedMetricSlotId = useMemo(() => {
    if (!selectedWidgetId?.startsWith("metric-slot:")) return null;
    const slotId = selectedWidgetId.replace("metric-slot:", "") as DashboardMetricSlotId;
    return resolvedMetricSlots.some((slot) => slot.id === slotId) ? slotId : null;
  }, [selectedWidgetId, resolvedMetricSlots]);
  const handleMetricSlotSelect = useCallback(
    (slotId: DashboardMetricSlotId) => {
      if (!isDashboardEditing) return;
      selectWidget(getMetricSlotWidgetId(slotId));
    },
    [isDashboardEditing, selectWidget],
  );
  const handleSlotReorder = useCallback(
    (
      slotType: (typeof DASHBOARD_METRIC_SLOT_TYPES)[keyof typeof DASHBOARD_METRIC_SLOT_TYPES],
      activeId: DashboardMetricSlotId,
      overId: DashboardMetricSlotId,
    ) => {
      if (activeId === overId) return;
      const resolved = resolveMetricSlots(metricSlotsBlock.slots);
      const targetSlots = resolved.filter((slot) => slot.slotType === slotType);
      const oldIndex = targetSlots.findIndex((slot) => slot.id === activeId);
      const newIndex = targetSlots.findIndex((slot) => slot.id === overId);
      if (oldIndex < 0 || newIndex < 0) return;
      const reordered = arrayMove(targetSlots, oldIndex, newIndex).map((slot, index) => ({
        ...slot,
        order: index,
      }));
      const otherSlots = resolved.filter((slot) => slot.slotType !== slotType);
      startDashboardTransition(() => {
        setMetricSlotsBlock({
          slots: [...reordered, ...otherSlots],
        });
      });
    },
    [metricSlotsBlock.slots, setMetricSlotsBlock],
  );
  const handleHeroSlotReorder = useCallback(
    (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) =>
      handleSlotReorder(DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP, activeId, overId),
    [handleSlotReorder],
  );
  const handleQuickSlotReorder = useCallback(
    (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) =>
      handleSlotReorder(DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS, activeId, overId),
    [handleSlotReorder],
  );
  const handleCalendarSlotReorder = useCallback(
    (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) =>
      handleSlotReorder(DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY, activeId, overId),
    [handleSlotReorder],
  );
  const handleHabitsSlotReorder = useCallback(
    (activeId: DashboardMetricSlotId, overId: DashboardMetricSlotId) =>
      handleSlotReorder(DASHBOARD_METRIC_SLOT_TYPES.HABITS, activeId, overId),
    [handleSlotReorder],
  );

  useEffect(() => {
    if (!user || onboardingLoading || progress.isComplete) return;
    if (progress.steps.feedback.completed) {
      setFeedbackModalOpen(false);
      return;
    }
    if (!hasPromptedFeedbackRef.current) {
      setFeedbackModalOpen(true);
      hasPromptedFeedbackRef.current = true;
      void markPrompted();
    }
  }, [user, onboardingLoading, progress.isComplete, progress.steps.feedback.completed, markPrompted]);

  useEffect(() => {
    if (!user || onboardingLoading || progress.isComplete) return;

    const now = new Date().toISOString();
    const payload: Partial<Record<OnboardingStep, StepPayload>> = {};
    const attemptedSteps: OnboardingStep[] = [];

    const markStep = (step: OnboardingStep, condition: boolean) => {
      if (!condition || onboardingStepGateRef.current[step]) {
        return;
      }
      payload[step] = { completedAt: now };
      onboardingStepGateRef.current[step] = true;
      attemptedSteps.push(step);
    };

    markStep("topic", !progress.steps.topic.completed && totalTopics > 0);
    markStep("session", !progress.steps.session.completed && totalSessions > 0);
    markStep("stats", !progress.steps.stats.completed && studyData.length > 0);

    if (Object.keys(payload).length === 0) return;

    const flush = async () => {
      try {
        await completeSteps(payload);
      } catch (error) {
        console.error("Failed to complete onboarding steps:", error);
      } finally {
        attemptedSteps.forEach((step) => {
          onboardingStepGateRef.current[step] = false;
        });
      }
    };

    void flush();
  }, [
    completeSteps,
    onboardingLoading,
    progress.isComplete,
    progress.steps.session.completed,
    progress.steps.stats.completed,
    progress.steps.topic.completed,
    studyData.length,
    totalSessions,
    totalTopics,
    user,
  ]);

  const handleGoToTopics = useCallback(() => {
    router.push("/topics?from=onboarding");
  }, [router]);

  const handleGoToSessions = useCallback(() => {
    router.push("/sessions?from=onboarding&duration=25");
  }, [router]);

  const handleGoToStats = useCallback(() => {
    const target = statsSectionRef.current;
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      router.push("/dashboard#study-stats");
    }
    void completeStep("stats", { completedAt: new Date().toISOString() });
  }, [router, completeStep]);

  const handleLaunchFeedback = useCallback(() => {
    setFeedbackModalOpen(true);
    if (!progress.steps.feedback.completed) {
      void markPrompted();
    }
  }, [progress.steps.feedback.completed, markPrompted]);

  const handleFeedbackSubmit = useCallback(
    async (formData: FeedbackFormData) => {
      if (!user) return;
      setIsSubmittingFeedback(true);
      setFeedbackError("");

      const sanitizedOther = formData.otherText.trim();

      try {
        await supabase
          .from("user_feedback")
          .upsert(
            {
              user_id: user.id,
              answer_option: formData.answerOption,
              other_text: sanitizedOther || null,
              is_answered: true,
              remind_me_later_count: remindCount,
            },
            { onConflict: "user_id" },
          );

        await completeStep("feedback", {
          answerOption: formData.answerOption,
          otherText: sanitizedOther,
          remindCount,
          promptedAt: progress.steps.feedback.lastPromptedAt ?? new Date().toISOString(),
        });

        setFeedbackModalOpen(false);
      } catch (error) {
        console.error("Error saving onboarding feedback:", error);
        setFeedbackError("We could not save your response. Please try again.");
      } finally {
        setIsSubmittingFeedback(false);
      }
    },
    [user, completeStep, remindCount, progress.steps.feedback.lastPromptedAt],
  );

  const handleFeedbackRemindLater = useCallback(async () => {
    if (!user) return;
    setIsSubmittingFeedback(true);
    setFeedbackError("");

    try {
      const nextCount = remindCount + 1;
      await supabase
        .from("user_feedback")
        .upsert(
          {
            user_id: user.id,
            answer_option: progress.steps.feedback.answerOption || null,
            other_text: progress.steps.feedback.otherText || null,
            is_answered: false,
            remind_me_later_count: nextCount,
          },
          { onConflict: "user_id" },
        );

      await markReminder();
      setFeedbackModalOpen(false);
    } catch (error) {
      console.error("Error updating onboarding reminder preference:", error);
      setFeedbackError("We could not update your preference. Please try again.");
    } finally {
      setIsSubmittingFeedback(false);
    }
  }, [user, remindCount, progress.steps.feedback.answerOption, progress.steps.feedback.otherText, markReminder]);

  const openMentorWithPrompt = useOpenMentorWithPrompt();

  const quickStartHydration = useMemo(
    () => ({
      presets: initialQuickStart?.presets ?? [],
      autoStart: initialQuickStart?.autoStart ?? true,
    }),
    [initialQuickStart],
  );
  const [quickSuggestion, setQuickSuggestion] = useState<QuickStartSuggestion | null>(() =>
    buildQuickStartSuggestion(initialDashboardData?.quickStartSeed ?? null),
  );
  const [isQuickSuggestionLoading, setQuickSuggestionLoading] = useState<boolean>(false);
  useEffect(() => {
    setQuickSuggestion(buildQuickStartSuggestion(quickStartSeed));
  }, [quickStartSeed]);

  const refreshQuickSuggestion = useCallback(async () => {
    if (!user) {
      setQuickSuggestion(null);
      return;
    }
    setQuickSuggestionLoading(true);
    try {
      const timezone =
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC"
          : "UTC";
      const { data, error } = await supabase.rpc("get_quick_start_seed", {
        p_timezone: timezone,
      });
      if (error) throw error;
      setQuickSuggestion(buildQuickStartSuggestion((data as QuickStartSeed) ?? null));
    } catch (err) {
      console.error("Failed to compute Quick Start suggestion", err);
      setQuickSuggestion(null);
    } finally {
      setQuickSuggestionLoading(false);
    }
  }, [user]);

  const shouldShowJourney = useMemo(
    () => !onboardingLoading && !progress.isComplete,
    [onboardingLoading, progress.isComplete],
  );

  const shouldShowFeedbackModal = isFeedbackModalOpen && !progress.steps.feedback.completed;

  const topicUnlocked = progress.steps.topic.completed;
  const sessionUnlocked = progress.steps.session.completed;
  const statsUnlocked = progress.steps.stats.completed;

  const renderQuickStartPlaceholder = useCallback(
    () => (
      <OnboardingPlaceholderCard
        title="Quick Start"
        message="Your top topic will appear here once you create one."
        hint="Create your first topic to generate personalized quick-start options."
        icon={<IconWriting size={20} className="text-white/70" />}
        disableAnimations={disableOnboardingAnimations}
      />
    ),
    [disableOnboardingAnimations],
  );

  const renderStudyCalendarPlaceholder = useCallback(
    () => (
      <OnboardingPlaceholderCard
        title="Study Calendar"
        message="No sessions yet (this will fill up when you start studying)"
        hint="Kick off your first focus session to watch the calendar come alive."
        icon={<IconCalendar size={20} className="text-white/70" />}
        accent="emerald"
        disableAnimations={disableOnboardingAnimations}
      />
    ),
    [disableOnboardingAnimations],
  );

  const renderAnalyticsPlaceholder = useCallback(
    () => (
      <OnboardingPlaceholderCard
        title="Insights"
        message="Finish and view your stats to unlock more analytics."
        hint="Check your session summary to reveal charts and deeper insights."
        icon={<IconChartHistogram size={20} className="text-white/70" />}
        accent="blue"
        disableAnimations={disableOnboardingAnimations}
      />
    ),
    [disableOnboardingAnimations],
  );

  const renderZoneContent = useCallback(
    (zoneId: DashboardZoneId, density: DashboardZoneDensity): ReactNode => {
      switch (zoneId) {
        case DASHBOARD_ZONE_IDS.hero:
          return (
            <HeroZoneContent
              totalSecondsWithSession={totalSecondsWithSession}
              heroMetricSlots={heroMetricSlots}
              metricValues={metricValues}
              metricLoadingState={metricLoadingState}
              isDashboardEditing={isDashboardEditing}
              selectedMetricSlotId={selectedMetricSlotId}
              handleMetricSlotSelect={handleMetricSlotSelect}
              handleHeroSlotReorder={handleHeroSlotReorder}
            />
          );
        case DASHBOARD_ZONE_IDS.quickStart:
          if (hideQuickStartZone) {
            return null;
          }
          return (
            <QuickStartZoneContent
              density={density}
              topicUnlocked={topicUnlocked}
              quickSuggestion={quickSuggestion}
              isQuickSuggestionLoading={isQuickSuggestionLoading}
              refreshQuickSuggestion={refreshQuickSuggestion}
              quickStartHydration={quickStartHydration}
              quickMetricSlots={quickMetricSlots}
              metricValues={metricValues}
              metricLoadingState={metricLoadingState}
              isDashboardEditing={isDashboardEditing}
              selectedMetricSlotId={selectedMetricSlotId}
              handleMetricSlotSelect={handleMetricSlotSelect}
              handleQuickSlotReorder={handleQuickSlotReorder}
              renderQuickStartPlaceholder={renderQuickStartPlaceholder}
              disableAnimations={disableOnboardingAnimations}
              showQuickStartCard={showQuickStartCard}
              showQuickMetrics={showQuickStartMetrics}
            />
          );
        case DASHBOARD_ZONE_IDS.calendar: {
          const calendarPadding = density === "compact" ? { xs: 2, sm: 2.5 } : { xs: 2.5, sm: 3 };
          const calendarBody = calendarZoneVisible ? (
            <Suspense fallback={<CalendarFallback />}>
              <StudyCalendar
                dailyStudyData={studyData}
                currentDate={currentDate}
                setCurrentDate={setCurrentDate}
                summarySlots={calendarMetricSlots}
                metricValues={calendarMetricValues}
                summaryMetricLoading={calendarMetricLoading}
                onSummarySlotSelect={handleMetricSlotSelect}
                onSummarySlotReorder={handleCalendarSlotReorder}
                selectedSlotId={selectedMetricSlotId}
                isEditing={isDashboardEditing}
                initialViewPreference={initialUserSettings?.calendar_mode_preference ?? null}
              />
            </Suspense>
          ) : (
            <CalendarFallback />
          );
          return (
            <OnboardingGate
              unlocked={sessionUnlocked}
              placeholder={renderStudyCalendarPlaceholder()}
              className="h-full"
              disableAnimations={disableOnboardingAnimations}
            >
              <div ref={calendarZoneTargetRef} className="h-full">
                <CustomBox
                  bordered
                  sx={{
                    p: calendarPadding,
                    display: "flex",
                    flexDirection: "column",
                    minHeight: { xs: 360, md: 420 },
                  }}
                >
                  {calendarBody}
                </CustomBox>
              </div>
            </OnboardingGate>
          );
        }
        case DASHBOARD_ZONE_IDS.streak: {
          if (!user && !allowUnauthenticatedBlocks) return null;
          const streakBody = streakZoneVisible ? (
            <Suspense fallback={<StreakFallback />}>
              <StudyStreak
                currentStreak={currentStreak}
                longestStreak={longestStreak}
                streakHistory={streakHistory}
                plan={plan}
                freezeSummary={freezeSummary}
              />
            </Suspense>
          ) : (
            <StreakFallback />
          );
          return (
            <OnboardingGate
              unlocked={totalSessions > 0 || totalTopics > 0}
              placeholder={
                <OnboardingPlaceholderCard
                  title="Study Streak"
                  message="Keep showing up. We'll light up your streaks as sessions roll in."
                  hint="Create a topic or start a session to begin your streak."
                  disableAnimations={disableOnboardingAnimations}
                />
              }
              disableAnimations={disableOnboardingAnimations}
            >
              <div ref={streakZoneTargetRef}>{streakBody}</div>
            </OnboardingGate>
          );
        }
        case DASHBOARD_ZONE_IDS.habits: {
          if (!user && !allowUnauthenticatedBlocks) return null;
          const habitsSpacing = density === "compact" ? 2 : 3;
          const habitsBody = habitsZoneVisible ? (
            <Suspense fallback={<HabitsFallback />}>
              <HabitsCard
                stats={studyStats}
                loading={studyStatsLoading}
                metricSlots={habitsMetricSlots}
                metricValues={metricValues}
                metricLoading={metricLoadingState}
                isEditing={isDashboardEditing}
                selectedSlotId={selectedMetricSlotId}
                onSelectSlot={handleMetricSlotSelect}
                onReorderSlots={handleHabitsSlotReorder}
                dailyStudyData={studyData}
                userId={allowUnauthenticatedBlocks ? null : user?.id ?? null}
              />
            </Suspense>
          ) : (
            <HabitsFallback />
          );
          return (
            <OnboardingGate
              unlocked={statsUnlocked}
              placeholder={renderAnalyticsPlaceholder()}
              disableAnimations={disableOnboardingAnimations}
            >
              <CustomStack spacing={habitsSpacing}>
                <div
                  ref={(node) => {
                    statsSectionRef.current = node;
                    habitsZoneTargetRef(node);
                  }}
                  id="study-stats"
                  className="scroll-mt-24"
                >
                  {habitsBody}
                </div>
                <CustomStack spacing={habitsSpacing}>
                  <Notification
                    text="View your mentor's daily reflection"
                    onClick={() =>
                      openMentorWithPrompt(PRESET_MENTOR_PROMPTS.daily_reflection.prompt, {
                        type: "daily",
                        date: currentDate,
                      })
                    }
                    className="mb-0 !p-4"
                  />
                  <Notification
                    text="View your mentor's weekly reflection"
                    onClick={() =>
                      openMentorWithPrompt(PRESET_MENTOR_PROMPTS.weekly_report.prompt, {
                        type: "weekly",
                      })
                    }
                    className="mb-4 !p-4"
                  />
                </CustomStack>
              </CustomStack>
            </OnboardingGate>
          );
        }
        default:
          return null;
      }
    },
    [
      allowUnauthenticatedBlocks,
      calendarMetricSlots,
      calendarZoneTargetRef,
      calendarZoneVisible,
      currentDate,
      currentStreak,
      disableOnboardingAnimations,
      formatTime,
      freezeSummary,
      handleCalendarSlotReorder,
      handleHabitsSlotReorder,
      handleHeroSlotReorder,
      handleMetricSlotSelect,
      handleQuickSlotReorder,
      habitsMetricSlots,
      habitsZoneTargetRef,
      habitsZoneVisible,
      heroMetricSlots,
      isBreak,
      isDashboardEditing,
      isQuickSuggestionLoading,
      isRunning,
      longestStreak,
      metricLoadingState,
      metricValues,
      openMentorWithPrompt,
      plan,
      quickMetricSlots,
      hideQuickStartZone,
      quickStartHydration,
      quickSuggestion,
      refreshQuickSuggestion,
      renderAnalyticsPlaceholder,
      renderQuickStartPlaceholder,
      showQuickStartCard,
      showQuickStartMetrics,
      renderStudyCalendarPlaceholder,
      selectedMetricSlotId,
      sessionUnlocked,
      setCurrentDate,
      statsUnlocked,
      studyData,
      studyStats,
      studyStatsLoading,
      streakHistory,
      streakZoneTargetRef,
      streakZoneVisible,
      time,
      topicUnlocked,
      totalSecondsWithSession,
      totalSessions,
      totalTopics,
      user,
      calendarMetricLoading,
      calendarMetricValues,
      initialUserSettings?.calendar_mode_preference,

    ],
  );

  const zoneCards = useMemo<ZoneCardEntry[]>(() => {
    const cards: ZoneCardEntry[] = [];
    visibleZoneIds.forEach((zoneId) => {
      const density = zoneDensityMap[zoneId];
      const content = renderZoneContent(zoneId, density);
      if (content == null) return;
      cards.push({ id: zoneId, density, content });
    });
    return cards;
  }, [visibleZoneIds, zoneDensityMap, renderZoneContent]);
  const renderedZoneIds = useMemo<DashboardZoneId[]>(() => zoneCards.map((entry) => entry.id), [zoneCards]);
  const hasInitializedSelectionRef = useRef(false);

  useEffect(() => {
    if (!isDashboardEditing) {
      hasInitializedSelectionRef.current = false;
      return;
    }

    if (hasInitializedSelectionRef.current) return;
    if (selectedWidgetId) return;

    const firstZone = renderedZoneIds[0];
    if (firstZone) {
      hasInitializedSelectionRef.current = true;
      selectWidget(getZoneWidgetId(firstZone));
    }
  }, [isDashboardEditing, selectedWidgetId, renderedZoneIds, selectWidget]);

  const dashboardSurface = useMemo(
    () =>
      allowDashboardCustomization
        ? {
          id: "dashboard",
          title: "Dashboard customization",
          surfaceLabel: "Dashboard",
          description: "Layout, drag handles, and live preview stay in sync.",
        }
        : null,
    [allowDashboardCustomization],
  );
  useCustomizationSurface(dashboardSurface);

  const zoneStack = useMemo(
    () => (
      <CustomStack ref={dashboardRef} spacing={6}>
        {zoneCards.map(({ id, density, content }) => {
          const widgetId = getZoneWidgetId(id);
          const zoneMeta = DASHBOARD_ZONE_DEFINITIONS[id];
          const handleSelectZone = () => {
            if (!isDashboardEditing) return;
            selectWidget(widgetId);
          };
          return (
            <DashboardZoneCard
              key={id}
              zoneId={id}
              zoneTitle={zoneMeta.title}
              density={density}
              isEditing={isDashboardEditing}
              isSelected={selectedWidgetId === widgetId}
              onSelect={handleSelectZone}
            >
              {content}
            </DashboardZoneCard>
          );
        })}
      </CustomStack>
    ),
    [zoneCards, isDashboardEditing, selectWidget, selectedWidgetId],
  );

  return (
    <>
      <main className="relative min-h-screen bg-black pt-6 pb-10">
        <UserOnboardingFeedbackModal
          isOpen={shouldShowFeedbackModal}
          onSubmit={handleFeedbackSubmit}
          onRemindLater={handleFeedbackRemindLater}
          isSubmitting={isSubmittingFeedback}
          errorMessage={feedbackError}
          initialAnswer={initialFeedbackAnswer}
          initialOtherText={initialFeedbackOther}
          remindCount={remindCount}
        />

        <CustomContainer maxWidth="xl">
          <CustomStack spacing={6} className="relative z-10">
            <CustomStack
              spacing={4}
              direction={{ xs: "column", lg: "row" }}
              alignItems={{ xs: "flex-start", lg: "center" }}
              justifyContent="space-between"
              sx={{ flexWrap: { xs: "wrap", lg: "nowrap" }, rowGap: 3 }}
            >
              <CustomStack
                spacing={2}
                direction={{ xs: "column", sm: "row" }}
                alignItems={{ xs: "flex-start", sm: "center" }}
                flexWrap="wrap"
              >
                <CustomStack direction="row" spacing={1} alignItems="baseline" flexWrap="wrap">
                  <CustomTypography variant="h3" responsive sx={{ fontWeight: 700 }}>
                    Welcome back {username}
                  </CustomTypography>
                  {plan && (
                    <CustomTypography variant="subtitle2" color="text.secondary">
                      ({plan})
                    </CustomTypography>
                  )}
                </CustomStack>
                {showDiscordInvite && <DiscordInviteButton size="sm" className="self-start" />}
              </CustomStack>
              <CustomStack
                spacing={{ xs: 2, md: 3 }}
                direction={{ xs: "column", md: "row" }}
                alignItems={{ xs: "flex-start", md: "center" }}
                justifyContent="flex-end"
                className="w-full lg:w-auto"
              >
                <WhatsNewPill items={nyficNewsItems} className="w-full md:w-auto lg:min-w-[280px]" />
                <UserBadges
                  user={user}
                  initialBadges={initialUserSettings?.badges ?? null}
                  className="w-full md:w-auto justify-start md:justify-end"
                />
              </CustomStack>
            </CustomStack>

            <OnboardingJourneyOverlay
              isVisible={shouldShowJourney}
              progress={progress}
              onLaunchFeedback={handleLaunchFeedback}
              onGoToTopics={handleGoToTopics}
              onGoToSessions={handleGoToSessions}
              onGoToStats={handleGoToStats}
              disableAnimations={disableOnboardingAnimations}
            />

            {isDashboardEditing ? (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragStart={handleZoneDragStart}
                onDragEnd={handleZoneDragEnd}
                onDragCancel={handleZoneDragCancel}
              >
                <SortableContext items={renderedZoneIds} strategy={verticalListSortingStrategy}>
                  {zoneStack}
                </SortableContext>
                <DragOverlay dropAnimation={null}>
                  {activeZoneId ? (
                    <div className="w-full rounded-[28px] border border-white/15 bg-[#070709]/90 px-4 py-3 text-center text-sm font-semibold text-white/80">
                      {DASHBOARD_ZONE_DEFINITIONS[activeZoneId]?.title ?? "Moving"}
                    </div>
                  ) : null}
                </DragOverlay>
              </DndContext>
            ) : (
              zoneStack
            )}
          </CustomStack>
        </CustomContainer>
      </main>
      {allowDashboardCustomization ? (
        <CustomizationPanel surfaceId="dashboard" title="Workspace controls">
          <DashboardCustomizationPanelContent />
        </CustomizationPanel>
      ) : null}
    </>
  );
};

export default DashboardClient;
