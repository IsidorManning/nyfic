"use client";

import { useAuth } from "@/lib/AuthContext";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import { useCallback, useEffect, useMemo, useState } from "react";

const supabase = createBrowserSupabase();

export type CustomizationSurfaceId = "dashboard" | "sessions";

type CustomizationExperienceEntry = {
  seen?: boolean;
  seen_at?: string | null;
};

type CustomizationExperienceMap = Record<string, CustomizationExperienceEntry | undefined> | null;

const isNoRowError = (error: unknown) => {
  if (!error || typeof error !== "object") return false;
  const code = (error as { code?: string; details?: string; message?: string }).code;
  if (typeof code === "string") return code === "PGRST116";
  const message = (error as { details?: string; message?: string }).details ?? (error as { message?: string }).message;
  return typeof message === "string" && message.includes("PGRST116");
};

export const useCustomizationNudge = (surface: CustomizationSurfaceId | null | undefined) => {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [experience, setExperience] = useState<CustomizationExperienceMap>(null);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!userId) {
      setExperience(null);
      setLoading(false);
      return;
    }

    let isActive = true;
    const loadExperience = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from("user_feedback")
          .select("customization_experience")
          .eq("user_id", userId)
          .maybeSingle();

        if (!isActive) return;

        if (error && !isNoRowError(error)) {
          console.error("Failed to fetch customization experience:", error);
          setExperience(null);
          return;
        }

        const payload = (data?.customization_experience as CustomizationExperienceMap) ?? null;
        setExperience(payload);
      } catch (error) {
        if (!isActive) return;
        console.error("Unexpected customization experience error:", error);
        setExperience(null);
      } finally {
        if (isActive) setLoading(false);
      }
    };

    void loadExperience();

    return () => {
      isActive = false;
    };
  }, [userId]);

  const shouldHighlight = useMemo(() => {
    if (!userId || !surface) return false;
    const entry = experience?.[surface];
    return entry?.seen !== true;
  }, [experience, surface, userId]);

  const markSurfaceSeen = useCallback(
    async (targetSurface?: CustomizationSurfaceId | null) => {
      const resolvedSurface = targetSurface ?? surface;
      if (!userId || !resolvedSurface) return;

      const now = new Date().toISOString();
      const snapshot: NonNullable<CustomizationExperienceMap> = {
        ...(experience ?? {}),
        [resolvedSurface]: { seen: true, seen_at: now },
      };
      setExperience(snapshot);

      try {
        await supabase
          .from("user_feedback")
          .upsert(
            {
              user_id: userId,
              customization_experience: snapshot,
            },
            { onConflict: "user_id" },
          );
      } catch (error) {
        console.error("Failed to persist customization experience:", error);
      }
    },
    [experience, surface, userId],
  );

  return {
    loading,
    shouldHighlight,
    markSurfaceSeen,
  };
};

