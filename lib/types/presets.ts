export type StudyPresetSource = "manual" | "suggestion" | "session";

export type StudyPresetRecord = {
  id: string;
  user_id: string;
  label: string;
  topic_id: string | null;
  mode: string;
  duration_minutes: number;
  notes: string | null;
  is_favorite: boolean;
  favorite_rank: number | null;
  is_primary_quick_start: boolean;
  source: StudyPresetSource;
  metadata: Record<string, any> | null;
  created_at: string;
  updated_at: string;
};

export type StudyPresetSummary = {
  id: string;
  label: string;
  durationMinutes: number;
  topicId: string | null;
  topicName: string | null;
  mode: string;
  source: StudyPresetSource;
  notes?: string | null;
  metadata?: Record<string, any> | null;
};

export type CreateStudyPresetInput = {
  label: string;
  topicId?: string | null;
  topicName?: string | null;
  durationMinutes: number;
  mode?: string;
  notes?: string | null;
  isFavorite?: boolean;
  makePrimary?: boolean;
  source?: StudyPresetSource;
  metadata?: Record<string, any> | null;
};

export type UpdateStudyPresetInput = Partial<Omit<CreateStudyPresetInput, "makePrimary">>;
