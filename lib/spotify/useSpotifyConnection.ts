"use client";

import { useCallback, useEffect, useState } from "react";

const SPOTIFY_FEATURE_ENABLED = process.env.NEXT_PUBLIC_SPOTIFY_ENABLED === "true";

export type SpotifyProfileState = {
  id: string;
  displayName?: string | null;
  email?: string | null;
  product?: string | null;
  avatarUrl?: string | null;
  scopes?: string[];
  updatedAt?: string | null;
};

type SpotifyStatusResponse =
  | {
      connected: true;
      profile: SpotifyProfileState;
    }
  | {
      connected: false;
      error?: string;
    };

const buildLoginUrl = (nextPath?: string) => {
  const params = new URLSearchParams();
  if (nextPath) {
    params.set("next", nextPath);
  }
  const query = params.toString();
  return `/api/spotify/login${query ? `?${query}` : ""}`;
};

export type SpotifyConnectionState = {
  loading: boolean;
  connected: boolean;
  available: boolean;
  profile: SpotifyProfileState | null;
  error: string | null;
  refresh: () => Promise<void>;
  connect: (nextPath?: string) => void;
  disconnect: () => Promise<void>;
};

export const useSpotifyConnection = (): SpotifyConnectionState => {
  const [profile, setProfile] = useState<SpotifyProfileState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!SPOTIFY_FEATURE_ENABLED) {
      setProfile(null);
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/spotify/status", { cache: "no-store" });
      if (response.status === 401) {
        setProfile(null);
        setLoading(false);
        return;
      }
      const data = (await response.json()) as SpotifyStatusResponse;
      if ("connected" in data && data.connected) {
        setProfile(data.profile);
      } else {
        setProfile(null);
        setError("error" in data ? data.error ?? null : null);
      }
    } catch (issue) {
      console.error("Failed to load Spotify status", issue);
      setError("Unable to load Spotify status right now.");
    } finally {
      setLoading(false);
    }
  }, []);

  const connect = useCallback((nextPath?: string) => {
    if (!SPOTIFY_FEATURE_ENABLED) return;
    if (typeof window === "undefined") return;
    const target =
      nextPath ??
      `${window.location.pathname}${window.location.search ?? ""}`;
    window.location.href = buildLoginUrl(target);
  }, []);

  const disconnect = useCallback(async () => {
    if (!SPOTIFY_FEATURE_ENABLED) return;
    await fetch("/api/spotify/disconnect", { method: "DELETE" });
    await refresh();
  }, [refresh]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return {
    loading,
    connected: Boolean(profile),
    profile,
    error,
    refresh,
    connect,
    disconnect,
    available: SPOTIFY_FEATURE_ENABLED,
  };
};
