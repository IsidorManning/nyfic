"use client";

import React, { useMemo } from "react";
import clsx from "clsx";
import {
  IconBrandSpotify,
  IconCheck,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconPlayerTrackPrev,
  IconMusic,
} from "@tabler/icons-react";
import { OverlayPage, CustomButton, CustomSoundSlider } from "@/components/ui";
import type {
  SpotifyConnectionState,
  SpotifyProfileState,
} from "@/lib/spotify/useSpotifyConnection";

export type SpotifyFocusCollection = {
  id: string;
  title: string;
  description: string;
  vibe: string;
  lengthLabel: string;
};

export type SpotifyQuickTrack = {
  id: string;
  title: string;
  artist: string;
  duration: string;
  energy: "low" | "medium" | "high";
};

export const SPOTIFY_FOCUS_COLLECTIONS: SpotifyFocusCollection[] = [
  {
    id: "deep-focus",
    title: "Deep Focus",
    description: "Muted synths for long single-topic blocks.",
    vibe: "Ambient",
    lengthLabel: "2h 30m mix",
  },
  {
    id: "morning-sprint",
    title: "Morning Sprint",
    description: "Gentle piano builds momentum without jolts.",
    vibe: "Piano",
    lengthLabel: "45m mix",
  },
  {
    id: "lofi-warmup",
    title: "Warm-up Lo-fi",
    description: "Slow lofi layers to ease into a session.",
    vibe: "Lo-fi",
    lengthLabel: "1h loop",
  },
  {
    id: "rainy-break",
    title: "Rainy Breaks",
    description: "Soft rain textures for short reflective pauses.",
    vibe: "Nature",
    lengthLabel: "15m loop",
  },
];

export const SPOTIFY_SAMPLE_TRACKS: SpotifyQuickTrack[] = [
  { id: "night-shift", title: "Night Shift Window", artist: "Nala Rae", duration: "3:21", energy: "low" },
  { id: "glassworks", title: "Glassworks", artist: "Einaudi Ensemble", duration: "4:05", energy: "medium" },
  { id: "amber-lights", title: "Amber Lights", artist: "Khai Dreams", duration: "2:58", energy: "low" },
  { id: "pulse", title: "Pulse Memory", artist: "Future People", duration: "5:12", energy: "high" },
  { id: "lunar", title: "Lunar Outlines", artist: "Kaya Steps", duration: "3:47", energy: "medium" },
];

const DEFAULT_SAMPLE_TRACK: SpotifyQuickTrack =
  SPOTIFY_SAMPLE_TRACKS[0] ?? {
    id: "default-focus-track",
    title: "Soft focus warmup",
    artist: "Nyfic Labs",
    duration: "3:00",
    energy: "medium",
  };

const energyBadgeStyles: Record<SpotifyQuickTrack["energy"], string> = {
  low: "bg-white/10 text-white/70",
  medium: "bg-emerald-500/20 text-emerald-200",
  high: "bg-amber-400/10 text-amber-200",
};

type SpotifyFocusOverlayProps = {
  isOpen: boolean;
  onClose: () => void;
  connection: SpotifyConnectionState;
  selection: SpotifyFocusCollection;
  onSelectionChange: (next: SpotifyFocusCollection) => void;
  volume: number;
  onVolumeChange: (next: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  activeTrackId: string;
  onTrackSelect: (trackId: string) => void;
};

const SpotifyFocusOverlay: React.FC<SpotifyFocusOverlayProps> = ({
  isOpen,
  onClose,
  connection,
  selection,
  onSelectionChange,
  volume,
  onVolumeChange,
  isPlaying,
  onTogglePlay,
  activeTrackId,
  onTrackSelect,
}) => {
  const activeTrack = useMemo<SpotifyQuickTrack>(
    () => SPOTIFY_SAMPLE_TRACKS.find((track) => track.id === activeTrackId) ?? DEFAULT_SAMPLE_TRACK,
    [activeTrackId],
  );

  const handleTrackStep = (direction: 1 | -1) => {
    const currentIndex = SPOTIFY_SAMPLE_TRACKS.findIndex((track) => track.id === activeTrack.id);
    const mod = SPOTIFY_SAMPLE_TRACKS.length;
    const nextIndex = (currentIndex + direction + mod) % mod;
    onTrackSelect(SPOTIFY_SAMPLE_TRACKS[nextIndex]?.id ?? activeTrack.id);
  };

  const renderProfileSummary = (profile: SpotifyProfileState | null) => {
    if (!profile) {
      return <p className="text-sm text-white/70">Link your Spotify account to keep timer + playback in sync.</p>;
    }
    return (
      <div>
        <p className="text-sm text-white">
          Connected as <span className="font-semibold">{profile.displayName ?? profile.id}</span>
        </p>
        <p className="text-xs text-white/60">{profile.email ?? "Focus plan"}</p>
      </div>
    );
  };

  return (
    <OverlayPage
      isOpen={isOpen}
      onClose={onClose}
      title={
        <div className="flex items-center gap-2">
          <IconBrandSpotify className="text-[#1DB954]" size={20} />
          <span>Spotify focus companion</span>
        </div>
      }
      surfaceColor="#050505"
      maxWidthClassName="max-w-4xl"
    >
      <div className="space-y-6 text-white">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-500/15 via-slate-900 to-black p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>{renderProfileSummary(connection.profile)}</div>
            <div className="flex flex-wrap gap-2">
              {connection.connected ? (
                <>
                  <CustomButton variant="text" onClick={connection.disconnect}>
                    Disconnect
                  </CustomButton>
                  <CustomButton variant="outlined" onClick={onClose}>
                    Keep playing
                  </CustomButton>
                </>
              ) : (
                <CustomButton onClick={() => connection.connect()}>
                  Connect Spotify
                </CustomButton>
              )}
            </div>
          </div>
          {connection.error ? (
            <p className="mt-2 text-sm text-amber-200">Spotify returned: {connection.error}</p>
          ) : null}
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-3xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-wide text-white/60">Focus playlists</p>
            <p className="text-lg font-semibold text-white">Pick a vibe that matches your session</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {SPOTIFY_FOCUS_COLLECTIONS.map((preset) => {
                const active = preset.id === selection.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onSelectionChange(preset)}
                    className={clsx(
                      "relative flex w-full flex-col gap-1 rounded-2xl border px-4 py-3 text-left transition",
                      active
                        ? "border-emerald-400 bg-emerald-500/10"
                        : "border-white/10 hover:border-white/30 hover:bg-white/5",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold">{preset.title}</p>
                      {active ? <IconCheck size={16} className="text-emerald-400" /> : null}
                    </div>
                    <p className="text-xs text-white/60">{preset.description}</p>
                    <p className="text-xs text-white/40">
                      {preset.vibe} • {preset.lengthLabel}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase tracking-wide text-white/60">Upcoming tracks</p>
            <p className="text-lg font-semibold text-white">Queue curated for this playlist</p>
            <div className="mt-4 space-y-2">
              {SPOTIFY_SAMPLE_TRACKS.map((track) => {
                const active = track.id === activeTrack.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onTrackSelect(track.id)}
                    className={clsx(
                      "flex w-full items-center gap-3 rounded-2xl border px-3 py-2 text-left transition",
                      active
                        ? "border-emerald-400 bg-emerald-400/10"
                        : "border-white/10 hover:border-white/30 hover:bg-white/5",
                    )}
                  >
                    <IconMusic size={18} className="text-white/60" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">{track.title}</p>
                      <p className="truncate text-xs text-white/60">{track.artist}</p>
                    </div>
                    <span
                      className={clsx(
                        "rounded-full px-2 py-1 text-[10px] font-semibold uppercase tracking-wide",
                        energyBadgeStyles[track.energy],
                      )}
                    >
                      {track.energy}
                    </span>
                    <span className="text-xs font-mono text-white/50">{track.duration}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs uppercase tracking-wide text-white/60">Now queued</p>
              <p className="text-lg font-semibold text-white">{activeTrack.title}</p>
              <p className="text-sm text-white/60">
                {selection.title} • {activeTrack.artist}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleTrackStep(-1)}
                className="rounded-full border border-white/10 p-3 text-white/80 transition hover:border-white/40 hover:bg-white/10"
                aria-label="Previous track"
              >
                <IconPlayerTrackPrev size={18} />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                className="rounded-full border border-white/10 bg-white/10 p-4 text-white transition hover:border-white/50 hover:bg-white/20"
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <IconPlayerPause size={20} /> : <IconPlayerPlay size={20} />}
              </button>
              <button
                type="button"
                onClick={() => handleTrackStep(1)}
                className="rounded-full border border-white/10 p-3 text-white/80 transition hover:border-white/40 hover:bg-white/10"
                aria-label="Next track"
              >
                <IconPlayerTrackNext size={18} />
              </button>
            </div>
          </div>
          <div className="mt-4">
            <CustomSoundSlider
              value={volume}
              onChange={onVolumeChange}
              label="Spotify volume"
              compact
            />
          </div>
          <p className="mt-3 text-xs text-white/50">
            These controls mirror Spotify&apos;s Web Playback SDK. Chimes will still play using your timer volume.
          </p>
        </section>
      </div>
    </OverlayPage>
  );
};

export default SpotifyFocusOverlay;
