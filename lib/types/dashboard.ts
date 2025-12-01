import type { StudyPresetRecord } from "@/lib/types/presets";

export type QuickStartSeed = {
  top_topic_id?: string | null;
  top_topic_name?: string | null;
  top_topic_seconds?: number;
  last_topic_id?: string | null;
  last_topic_name?: string | null;
  last_total_seconds?: number;
  last_started_at?: string | null;
};

export type PersistedSurfaceState = {
  widgets: Record<string, any>;
  blocks: Record<string, any>;
};

export type PersistedSurfaceMap = Record<string, PersistedSurfaceState>;

export type UserSettingsHydration = {
  user_id: string;
  badges: string[];
  quick_start_autostart: boolean | null;
  calendar_mode_preference: "month" | "year" | null;
};

export type QuickStartHydration = {
  presets: StudyPresetRecord[];
  autoStart: boolean;
};
