"use client";

import {
  DASHBOARD_METRIC_KEYS,
  DASHBOARD_METRIC_SLOT_TYPES,
  type DashboardMetricKey,
  type DashboardMetricSlotType,
} from "@/components/dashboard/metrics/catalog";
export { DASHBOARD_METRIC_SLOT_TYPES };

export const DASHBOARD_ZONE_IDS = {
  hero: "hero",
  quickStart: "quick-start",
  calendar: "calendar",
  streak: "streak",
  habits: "habits",
} as const;

export type DashboardZoneId = (typeof DASHBOARD_ZONE_IDS)[keyof typeof DASHBOARD_ZONE_IDS];

export type DashboardZoneDensity = "comfortable" | "compact";

export type DashboardZoneDefinition = {
  id: DashboardZoneId;
  title: string;
  description: string;
};

export const DASHBOARD_ZONE_DEFINITIONS: Record<DashboardZoneId, DashboardZoneDefinition> = {
  [DASHBOARD_ZONE_IDS.hero]: {
    id: DASHBOARD_ZONE_IDS.hero,
    title: "Hero zone",
    description: "Greeting, hero metrics, and live community totals.",
  },
  [DASHBOARD_ZONE_IDS.quickStart]: {
    id: DASHBOARD_ZONE_IDS.quickStart,
    title: "Quick start",
    description: "Recommendations, shortcuts, and KPI tiles.",
  },
  [DASHBOARD_ZONE_IDS.calendar]: {
    id: DASHBOARD_ZONE_IDS.calendar,
    title: "Calendar",
    description: "Study calendar with summary metrics.",
  },
  [DASHBOARD_ZONE_IDS.streak]: {
    id: DASHBOARD_ZONE_IDS.streak,
    title: "Streaks",
    description: "Current streak, freeze details, and charts.",
  },
  [DASHBOARD_ZONE_IDS.habits]: {
    id: DASHBOARD_ZONE_IDS.habits,
    title: "Habits & mentor",
    description: "Mentor reflections and productivity insights.",
  },
};

export const DASHBOARD_ALL_ZONE_IDS: DashboardZoneId[] = Object.values(DASHBOARD_ZONE_IDS);
export const DEFAULT_DASHBOARD_ZONE_ORDER: DashboardZoneId[] = [
  DASHBOARD_ZONE_IDS.hero,
  DASHBOARD_ZONE_IDS.quickStart,
  DASHBOARD_ZONE_IDS.calendar,
  DASHBOARD_ZONE_IDS.streak,
  DASHBOARD_ZONE_IDS.habits,
];

export const DASHBOARD_BLOCK_IDS = {
  layout: "dashboard-zones",
  metricSlots: "dashboard-metric-slots",
} as const;

export type DashboardLayoutPresetId = "balanced" | "focus" | "analytic";

export type DashboardLayoutPreset = {
  id: DashboardLayoutPresetId;
  title: string;
  description: string;
  order: DashboardZoneId[];
  visibility: Record<DashboardZoneId, boolean>;
  density: Record<DashboardZoneId, DashboardZoneDensity>;
};

const defaultVisibility = DASHBOARD_ALL_ZONE_IDS.reduce<Record<DashboardZoneId, boolean>>(
  (acc, id) => {
    acc[id] = true;
    return acc;
  },
  {} as Record<DashboardZoneId, boolean>,
);

const defaultDensity = DASHBOARD_ALL_ZONE_IDS.reduce<Record<DashboardZoneId, DashboardZoneDensity>>(
  (acc, id) => {
    acc[id] = "comfortable";
    return acc;
  },
  {} as Record<DashboardZoneId, DashboardZoneDensity>,
);

export const DASHBOARD_LAYOUT_PRESETS: Record<DashboardLayoutPresetId, DashboardLayoutPreset> = {
  balanced: {
    id: "balanced",
    title: "Balanced",
    description: "Original stack with everything visible.",
    order: [...DEFAULT_DASHBOARD_ZONE_ORDER],
    visibility: { ...defaultVisibility },
    density: { ...defaultDensity },
  },
  focus: {
    id: "focus",
    title: "Focus mode",
    description: "Quick start first, streak later, habits hidden.",
    order: [
      DASHBOARD_ZONE_IDS.quickStart,
      DASHBOARD_ZONE_IDS.hero,
      DASHBOARD_ZONE_IDS.calendar,
      DASHBOARD_ZONE_IDS.streak,
      DASHBOARD_ZONE_IDS.habits,
    ],
    visibility: {
      ...defaultVisibility,
      [DASHBOARD_ZONE_IDS.habits]: false,
    },
    density: {
      ...defaultDensity,
      [DASHBOARD_ZONE_IDS.quickStart]: "compact",
      [DASHBOARD_ZONE_IDS.calendar]: "compact",
    },
  },
  analytic: {
    id: "analytic",
    title: "Trend first",
    description: "Calendar and streak data at the top.",
    order: [
      DASHBOARD_ZONE_IDS.calendar,
      DASHBOARD_ZONE_IDS.streak,
      DASHBOARD_ZONE_IDS.hero,
      DASHBOARD_ZONE_IDS.quickStart,
      DASHBOARD_ZONE_IDS.habits,
    ],
    visibility: { ...defaultVisibility },
    density: {
      ...defaultDensity,
      [DASHBOARD_ZONE_IDS.hero]: "compact",
      [DASHBOARD_ZONE_IDS.calendar]: "comfortable",
    },
  },
};

export type DashboardZonesBlockConfig = {
  order: DashboardZoneId[];
  visibility: Record<DashboardZoneId, boolean>;
  density: Record<DashboardZoneId, DashboardZoneDensity>;
  presetId: DashboardLayoutPresetId | null;
};

export const DASHBOARD_METRIC_SLOT_IDS = {
  HERO_STRIP_1: "hero-strip-1",
  HERO_STRIP_2: "hero-strip-2",
  HERO_STRIP_3: "hero-strip-3",
  HERO_STRIP_4: "hero-strip-4",
  QUICK_STATS_1: "quick-stats-1",
  QUICK_STATS_2: "quick-stats-2",
  QUICK_STATS_3: "quick-stats-3",
  QUICK_STATS_4: "quick-stats-4",
  CALENDAR_SUMMARY_1: "calendar-summary-1",
  CALENDAR_SUMMARY_2: "calendar-summary-2",
  CALENDAR_SUMMARY_3: "calendar-summary-3",
  HABITS_ANCHOR_1: "habits-anchor-1",
  HABITS_ANCHOR_2: "habits-anchor-2",
  HABITS_ANCHOR_3: "habits-anchor-3",
} as const;

export type DashboardMetricSlotId =
  (typeof DASHBOARD_METRIC_SLOT_IDS)[keyof typeof DASHBOARD_METRIC_SLOT_IDS];

export type MetricCardAppearance = "spotlight" | "panel" | "stat";
export type MetricStylePreset = "obsidian" | "graphite" | "slate" | "void" | "ember";

export type MetricSlotConfig = {
  id: DashboardMetricSlotId;
  slotType: DashboardMetricSlotType;
  zoneId: DashboardZoneId;
  metricKey: DashboardMetricKey;
  order: number;
  isVisible: boolean;
  appearance?: MetricCardAppearance | undefined;
  useMetricIcon?: boolean | undefined;
  customEmoji?: string | null | undefined;
  stylePreset?: MetricStylePreset | undefined;
};

const buildSlot = (
  id: DashboardMetricSlotId,
  slotType: DashboardMetricSlotType,
  zoneId: DashboardZoneId,
  metricKey: DashboardMetricKey,
  order: number,
  appearance?: MetricCardAppearance,
  stylePreset: MetricStylePreset = "obsidian",
): MetricSlotConfig => {
  const slot: MetricSlotConfig = {
    id,
    slotType,
    zoneId,
    metricKey,
    order,
    isVisible: true,
    useMetricIcon: true,
    customEmoji: null,
    stylePreset,
  };
  if (appearance) {
    slot.appearance = appearance;
  }
  return slot;
};

export const DEFAULT_METRIC_SLOTS: MetricSlotConfig[] = [
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.HERO_STRIP_1,
    DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP,
    DASHBOARD_ZONE_IDS.hero,
    DASHBOARD_METRIC_KEYS.STREAK_DAYS,
    0,
    "spotlight",
    "graphite",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.HERO_STRIP_2,
    DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP,
    DASHBOARD_ZONE_IDS.hero,
    DASHBOARD_METRIC_KEYS.TODAY_TIME,
    1,
    "spotlight",
    "graphite",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.HERO_STRIP_3,
    DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP,
    DASHBOARD_ZONE_IDS.hero,
    DASHBOARD_METRIC_KEYS.TOTAL_SESSIONS,
    2,
    "spotlight",
    "graphite",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.HERO_STRIP_4,
    DASHBOARD_METRIC_SLOT_TYPES.HERO_STRIP,
    DASHBOARD_ZONE_IDS.hero,
    DASHBOARD_METRIC_KEYS.COMMUNITY_HOURS,
    3,
    "spotlight",
    "graphite",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.QUICK_STATS_1,
    DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS,
    DASHBOARD_ZONE_IDS.quickStart,
    DASHBOARD_METRIC_KEYS.LEVEL,
    0,
    "stat",
    "obsidian",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.QUICK_STATS_2,
    DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS,
    DASHBOARD_ZONE_IDS.quickStart,
    DASHBOARD_METRIC_KEYS.WEEK_TOP_TOPIC,
    1,
    "panel",
    "obsidian",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.QUICK_STATS_3,
    DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS,
    DASHBOARD_ZONE_IDS.quickStart,
    DASHBOARD_METRIC_KEYS.AVERAGE_DAILY_TIME,
    2,
    "stat",
    "obsidian",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.QUICK_STATS_4,
    DASHBOARD_METRIC_SLOT_TYPES.QUICK_STATS,
    DASHBOARD_ZONE_IDS.quickStart,
    DASHBOARD_METRIC_KEYS.FOCUS_QUALITY,
    3,
    "stat",
    "obsidian",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.CALENDAR_SUMMARY_1,
    DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY,
    DASHBOARD_ZONE_IDS.calendar,
    DASHBOARD_METRIC_KEYS.MONTH_TOP_TOPIC,
    0,
    "panel",
    "obsidian",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.CALENDAR_SUMMARY_2,
    DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY,
    DASHBOARD_ZONE_IDS.calendar,
    DASHBOARD_METRIC_KEYS.MONTH_TOTAL_TIME,
    1,
    "panel",
    "obsidian",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.CALENDAR_SUMMARY_3,
    DASHBOARD_METRIC_SLOT_TYPES.CALENDAR_SUMMARY,
    DASHBOARD_ZONE_IDS.calendar,
    DASHBOARD_METRIC_KEYS.MONTH_SESSION_COUNT,
    2,
    "panel",
    "obsidian",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.HABITS_ANCHOR_1,
    DASHBOARD_METRIC_SLOT_TYPES.HABITS,
    DASHBOARD_ZONE_IDS.habits,
    DASHBOARD_METRIC_KEYS.MOST_PRODUCTIVE_DAY,
    0,
    "panel",
    "graphite",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.HABITS_ANCHOR_2,
    DASHBOARD_METRIC_SLOT_TYPES.HABITS,
    DASHBOARD_ZONE_IDS.habits,
    DASHBOARD_METRIC_KEYS.PEAK_STUDY_HOUR,
    1,
    "panel",
    "graphite",
  ),
  buildSlot(
    DASHBOARD_METRIC_SLOT_IDS.HABITS_ANCHOR_3,
    DASHBOARD_METRIC_SLOT_TYPES.HABITS,
    DASHBOARD_ZONE_IDS.habits,
    DASHBOARD_METRIC_KEYS.AVERAGE_SESSION_LENGTH,
    2,
    "panel",
    "graphite",
  ),
];

const defaultSlotMap: Record<DashboardMetricSlotId, MetricSlotConfig> = DEFAULT_METRIC_SLOTS.reduce(
  (acc, slot) => {
    acc[slot.id] = slot;
    return acc;
  },
  {} as Record<DashboardMetricSlotId, MetricSlotConfig>,
);

export const resolveMetricSlots = (slots?: MetricSlotConfig[]): MetricSlotConfig[] => {
  const map = new Map<DashboardMetricSlotId, MetricSlotConfig>();
  Object.values(defaultSlotMap).forEach((slot) => map.set(slot.id, { ...slot }));
  if (Array.isArray(slots)) {
    slots.forEach((slot) => {
      if (!slot || !slot.id) return;
      const existing = map.get(slot.id);
      if (!existing) {
        map.set(slot.id as DashboardMetricSlotId, { ...slot });
        return;
      }
      const merged: MetricSlotConfig = {
        ...existing,
        ...slot,
        order: slot.order ?? existing.order,
        slotType: slot.slotType ?? existing.slotType,
        zoneId: slot.zoneId ?? existing.zoneId,
        useMetricIcon:
          slot.useMetricIcon === undefined ? existing.useMetricIcon : slot.useMetricIcon,
        customEmoji: slot.customEmoji ?? existing.customEmoji,
        stylePreset: slot.stylePreset ?? existing.stylePreset,
      };
      const nextAppearance = slot.appearance ?? existing.appearance;
      if (nextAppearance) {
        merged.appearance = nextAppearance;
      } else {
        delete merged.appearance;
      }
      map.set(slot.id as DashboardMetricSlotId, merged);
    });
  }
  return Array.from(map.values()).sort((a, b) => a.order - b.order);
};

export const filterMetricSlotsByType = (
  slots: MetricSlotConfig[],
  slotType: DashboardMetricSlotType,
) => slots.filter((slot) => slot.slotType === slotType);

export const getMetricSlotWidgetId = (slotId: DashboardMetricSlotId) => `metric-slot:${slotId}`;

export type MetricSlotsBlockConfig = {
  slots: MetricSlotConfig[];
};

export const DASHBOARD_BLOCK_DEFAULTS = {
  [DASHBOARD_BLOCK_IDS.layout]: {
    order: [...DEFAULT_DASHBOARD_ZONE_ORDER],
    visibility: { ...defaultVisibility },
    density: { ...defaultDensity },
    presetId: "balanced",
  } satisfies DashboardZonesBlockConfig,
  [DASHBOARD_BLOCK_IDS.metricSlots]: {
    slots: [...DEFAULT_METRIC_SLOTS],
  } satisfies MetricSlotsBlockConfig,
} as const;
