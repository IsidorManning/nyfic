"use client";

export const TIMER_WIDGET_IDS = {
  container: "timer-container",
  text: "timer-text",
  background: "timer-page-background",
  sound: "timer-sound",
} as const;

export const TIMER_LAYOUT_PRESETS = {
  minimal: {
    maxWidth: 520,
    padding: 24,
    borderRadius: 28,
    marginTop: 24,
    marginBottom: 32,
    verticalOffset: -20,
  },
  focused: {
    maxWidth: 640,
    padding: 32,
    borderRadius: 32,
    marginTop: 36,
    marginBottom: 48,
    verticalOffset: 0,
  },
  spacious: {
    maxWidth: 760,
    padding: 40,
    borderRadius: 36,
    marginTop: 48,
    marginBottom: 60,
    verticalOffset: 12,
  },
  hero: {
    maxWidth: 820,
    padding: 48,
    borderRadius: 40,
    marginTop: 60,
    marginBottom: 72,
    verticalOffset: 24,
  },
} as const;

export type TimerContainerConfig = {
  backgroundColor: string;
  backgroundOpacity: number;
  borderRadius: number;
  maxWidth: number;
  alignment: "left" | "center" | "right";
  padding: number;
  verticalOffset: number;
  marginTop: number;
  marginBottom: number;
  layoutPreset: keyof typeof TIMER_LAYOUT_PRESETS | null;
};

export type TimerTextConfig = {
  fontSize: number;
  fontWeight: number;
  color: string;
};

export type TimerBackgroundConfig = {
  overlayColor: string;
  overlayOpacity: number;
  blur: number;
};

export type TimerSoundConfig = {
  showInlineControls: boolean;
};

export const TIMER_BLOCK_IDS = {
  timerContainer: "session-block-container",
  header: "session-block-header",
  toolbar: "session-block-toolbar",
} as const;

export type TimerHeaderBlockConfig = {
  fontSize: number;
  fontWeight: number;
  color: string;
  gapToTimer: number;
  showTopic: boolean;
  showPomodoroCTA: boolean;
  customLabel: string;
  visible: boolean;
};

export type TimerContainerBlockLayout = {
  visible: boolean;
  padding: number;
  marginTop: number;
  marginBottom: number;
  verticalOffset: number;
  alignment: "left" | "center" | "right";
};

export const TIMER_WIDGET_DEFAULTS = {
  [TIMER_WIDGET_IDS.container]: {
    backgroundColor: "#0A0A0A",
    backgroundOpacity: 1.0,
    borderRadius: 32,
    maxWidth: 640,
    alignment: "center",
    padding: 32,
    verticalOffset: 0,
    marginTop: 32,
    marginBottom: 48,
    layoutPreset: "focused",
  } satisfies TimerContainerConfig,
  [TIMER_WIDGET_IDS.text]: {
    fontSize: 96,
    fontWeight: 600,
    color: "#F8F8F8",
  } satisfies TimerTextConfig,
  [TIMER_WIDGET_IDS.background]: {
    overlayColor: "#0A0A0A",
    overlayOpacity: 1,
    blur: 24,
  } satisfies TimerBackgroundConfig,
  [TIMER_WIDGET_IDS.sound]: {
    showInlineControls: false,
  } satisfies TimerSoundConfig,
};

export const TIMER_BLOCK_DEFAULTS = {
  [TIMER_BLOCK_IDS.header]: {
    fontSize: 24,
    fontWeight: 600,
    color: "#ffffff",
    gapToTimer: 24,
    showTopic: true,
    showPomodoroCTA: true,
    customLabel: "study time",
    visible: true,
  } satisfies TimerHeaderBlockConfig,
  [TIMER_BLOCK_IDS.timerContainer]: {
    visible: true,
    padding: 32,
    marginTop: 36,
    marginBottom: 48,
    verticalOffset: 0,
    alignment: "center",
  } satisfies TimerContainerBlockLayout,
} as const;

export const normalizeContainerOpacity = (
  value: unknown,
  fallback: number = TIMER_WIDGET_DEFAULTS[TIMER_WIDGET_IDS.container].backgroundOpacity,
) => {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const numeric = Number(value.trim());
    if (Number.isFinite(numeric)) {
      return numeric;
    }
  }
  return fallback;
};
