'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';

export type SessionTimePreset = {
  id: string;
  label: string;
  seconds: number;
  sort_order: number;
};

type InsertableSessionTimePreset = {
  user_id: string;
  label: string;
  seconds: number;
  sort_order: number;
};

export type AddPresetArgs = {
  seconds: number;
  label?: string;
};

const DEFAULT_PRESETS: SessionTimePreset[] = [
  { id: 'default-30m', label: '30 minutes', seconds: 30 * 60, sort_order: 0 },
  { id: 'default-45m', label: '45 minutes', seconds: 45 * 60, sort_order: 1 },
  { id: 'default-1h', label: '1 hour', seconds: 60 * 60, sort_order: 2 },
  { id: 'default-90m', label: '1h 30m', seconds: 90 * 60, sort_order: 3 },
  { id: 'default-2h', label: '2 hours', seconds: 120 * 60, sort_order: 4 },
];

const LOCAL_STORAGE_KEY = 'sessions.time.presets';
const supabase = createBrowserSupabase();

const readLocalPresets = (): SessionTimePreset[] | null => {
  if (typeof window === 'undefined') return null;
  try {
    const stored = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!stored) return null;
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (item) =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.label === 'string' &&
        typeof item.seconds === 'number',
    );
  } catch (error) {
    console.warn('Unable to parse stored time presets', error);
    return null;
  }
};

const persistLocalPresets = (presets: SessionTimePreset[]) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(presets));
  } catch (error) {
    console.warn('Unable to persist time presets locally', error);
  }
};

export const formatPresetDuration = (seconds: number): string => {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return minutes === 1 ? '1 minute' : `${minutes} minutes`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  if (remainingMinutes === 0) {
    return hours === 1 ? '1 hour' : `${hours} hours`;
  }
  return `${hours}h ${remainingMinutes}m`;
};

const normalizePresets = (presets: SessionTimePreset[]): SessionTimePreset[] =>
  presets
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((preset, index) => ({ ...preset, sort_order: index }));

const createLocalId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
};

export const useSessionTimePresets = () => {
  const { user } = useAuth() ?? {};
  const [presets, setPresets] = useState<SessionTimePreset[]>(DEFAULT_PRESETS);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const deriveDefaultLocalPresets = useCallback(() => {
    const local = readLocalPresets();
    if (local && local.length > 0) {
      return normalizePresets(local as SessionTimePreset[]);
    }
    return DEFAULT_PRESETS;
  }, []);

  const loadPresets = useCallback(async () => {
    if (!user?.id) {
      const localPresets = deriveDefaultLocalPresets();
      setPresets(localPresets);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const { data, error: queryError } = await supabase
        .from('session_time_presets')
        .select('id,label,seconds,sort_order')
        .eq('user_id', user.id)
        .order('sort_order', { ascending: true });

      if (queryError) {
        throw queryError;
      }

      if (data && data.length > 0) {
        const normalized = normalizePresets(data as SessionTimePreset[]);
        setPresets(normalized);
        persistLocalPresets(normalized);
        return;
      }

      // Seed defaults for existing users without presets yet.
      const payload: InsertableSessionTimePreset[] = DEFAULT_PRESETS.map((preset, index) => ({
        user_id: user.id,
        label: preset.label,
        seconds: preset.seconds,
        sort_order: index,
      }));

      const { data: seeded, error: seedError } = await supabase
        .from('session_time_presets')
        .insert(payload)
        .select('id,label,seconds,sort_order')
        .order('sort_order', { ascending: true });

      if (seedError) {
        throw seedError;
      }

      const normalizedSeeded = normalizePresets(seeded as SessionTimePreset[]);
      setPresets(normalizedSeeded);
      persistLocalPresets(normalizedSeeded);
    } catch (err) {
      console.error('Failed to load session time presets', err);
      setError('Unable to load time presets');
      const fallback = deriveDefaultLocalPresets();
      setPresets(fallback);
    } finally {
      setLoading(false);
    }
  }, [deriveDefaultLocalPresets, user]);

  useEffect(() => {
    void loadPresets();
  }, [loadPresets]);

  const addPreset = useCallback(
    async ({ seconds, label }: AddPresetArgs) => {
      const normalizedSeconds = Math.max(1, Math.round(seconds));
      if (presets.some((preset) => preset.seconds === normalizedSeconds)) {
        throw new Error('You already have a preset for that duration.');
      }

      const nextLabel = label?.trim().length ? label.trim() : formatPresetDuration(normalizedSeconds);
      const optimisticId = createLocalId();
      const optimisticPreset: SessionTimePreset = {
        id: optimisticId,
        label: nextLabel,
        seconds: normalizedSeconds,
        sort_order: presets.length,
      };

      setPresets((current) => {
        const next = normalizePresets([...current, optimisticPreset]);
        persistLocalPresets(next);
        return next;
      });

      if (!user?.id) {
        return optimisticPreset;
      }

      try {
        const { data, error: insertError } = await supabase
          .from('session_time_presets')
          .insert({
            user_id: user.id,
            label: nextLabel,
            seconds: normalizedSeconds,
            sort_order: presets.length,
          })
          .select('id,label,seconds,sort_order')
          .single();

        if (insertError) {
          throw insertError;
        }

        setPresets((current) => {
          const filtered = current.filter((preset) => preset.id !== optimisticId);
          const next = normalizePresets([...filtered, data as SessionTimePreset]);
          persistLocalPresets(next);
          return next;
        });
        return data as SessionTimePreset;
      } catch (err) {
        console.error('Failed to add preset', err);
        setPresets((current) => {
          const filtered = current.filter((preset) => preset.id !== optimisticId);
          const next = normalizePresets(filtered);
          persistLocalPresets(next);
          return next;
        });
        throw new Error('Unable to save preset. Please try again.');
      }
    },
    [presets, user],
  );

  const reorderPresets = useCallback(
    async (orderedIds: string[]) => {
      setPresets((current) => {
        const idToPreset = new Map(current.map((preset) => [preset.id, preset]));
        const next = orderedIds
          .map((id, index) => {
            const preset = idToPreset.get(id);
            if (!preset) return null;
            return { ...preset, sort_order: index };
          })
          .filter(Boolean) as SessionTimePreset[];
        if (next.length === current.length) {
          persistLocalPresets(next);
          return next;
        }
        return current;
      });

      if (!user?.id) return;
      try {
        await supabase.from('session_time_presets').upsert(
          orderedIds.map((id, index) => ({
            id,
            sort_order: index,
          })),
          { onConflict: 'id' },
        );
      } catch (err) {
        console.error('Failed to reorder presets', err);
        await loadPresets();
        throw new Error('Unable to reorder presets right now.');
      }
    },
    [loadPresets, user],
  );

  const deletePreset = useCallback(
    async (id: string) => {
      setPresets((current) => {
        const next = normalizePresets(current.filter((preset) => preset.id !== id));
        persistLocalPresets(next);
        return next;
      });

      if (!user?.id) return;
      try {
        await supabase.from('session_time_presets').delete().eq('id', id).eq('user_id', user.id);
      } catch (err) {
        console.error('Failed to delete preset', err);
        await loadPresets();
        throw new Error('Unable to delete preset right now.');
      }
    },
    [loadPresets, user],
  );

  const presetOptions = useMemo(
    () => presets.map((preset) => ({ label: preset.label, value: preset.seconds })),
    [presets],
  );

  return {
    presets,
    presetOptions,
    loading,
    error,
    addPreset,
    reorderPresets,
    deletePreset,
    refresh: loadPresets,
  };
};

export type UseSessionTimePresetsReturn = ReturnType<typeof useSessionTimePresets>;
