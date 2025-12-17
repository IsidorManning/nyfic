"use client";

import React, {
  useMemo,
  useState,
  useCallback,
  useEffect,
  Fragment,
  useRef,
} from 'react';
import clsx from 'clsx';
import Link from 'next/link';
import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconStopwatch,
  IconClock,
  IconNotes,
  IconListCheck,
  IconEdit,
  IconChevronRight,
  IconTag,
  IconAdjustmentsAlt,
  IconPalette,
  IconVolume,
  IconBrandSpotify,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerTrackNext,
} from '@tabler/icons-react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { useSessionSidebarPreference } from '@/lib/timer/context/hooks/useSessionSidebarPreference';
import { motion } from 'framer-motion';
import { useCustomizationMode } from '@/lib/CustomizationModeContext';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import CustomTooltip from '@/components/CustomTooltip';
import { resolveTopicAccentColor, topicAccentToRgba, extractTopicEmoji } from '@/lib/topics/presentation';
import { CustomSoundSlider, CustomSlider } from '@/components/ui';
import SpotifyFocusOverlay, {
  SPOTIFY_FOCUS_COLLECTIONS,
  SPOTIFY_SAMPLE_TRACKS,
  type SpotifyFocusCollection,
  type SpotifyQuickTrack,
} from '@/components/sessions/SpotifyFocusOverlay';
import { useSpotifyConnection } from '@/lib/spotify/useSpotifyConnection';

type Preset = { label: string; value: number };
type Topic = TopicRecord & { emoji?: string | null };

export type SessionsSidebarInteractionGuards = {
  disablePomodoro?: boolean;
  disableSpotify?: boolean;
};

type SessionsSidebarProps = {
  presets: Preset[];
  selectedTopic?: Topic | null;
  topics: Topic[];
  topicsLoading: boolean;
  onSelectPreset: (seconds: number) => void;
  onSelectTopic: (topic: Topic) => void;
  onOpenPresetOverlay: () => void;
  onOpenTopicOverlay: () => void;
  onOpenNotes?: () => void;
  onOpenTodos?: () => void;
  onManualEntry?: () => void;
  onOpenPomodoro?: () => void;
  headerText: string;
  statusInfo?: { label: string; value?: string | null } | null;
  fullscreenMode?: boolean;
  forceExpanded?: boolean;
  onInteractionZoneChange?: (active: boolean) => void;
  highlightSections?: {
    topics?: boolean;
    time?: boolean;
  };
  soundVolume: number;
  soundMuted: boolean;
  onSoundVolumeChange: (volume: number) => void;
  onSoundMuteToggle: () => void;
  navbarAware?: boolean;
  showCustomizationEntry?: boolean;
  onOpenCustomization?: () => void;
  interactionGuards?: SessionsSidebarInteractionGuards;
};

const DEFAULT_SPOTIFY_COLLECTION: SpotifyFocusCollection =
  SPOTIFY_FOCUS_COLLECTIONS[0] ?? {
    id: 'default-focus',
    title: 'Focus Mix',
    description: 'Ambient layers to keep attention steady.',
    vibe: 'Calm',
    lengthLabel: '60m loop',
  };

const DEFAULT_SPOTIFY_TRACK: SpotifyQuickTrack =
  SPOTIFY_SAMPLE_TRACKS[0] ?? {
    id: 'default-track',
    title: 'Deep Work Pulse',
    artist: 'Nyfic Collective',
    duration: '3:05',
    energy: 'medium',
  };

const SessionsSidebar: React.FC<SessionsSidebarProps> = ({
  presets,
  selectedTopic,
  topics,
  topicsLoading,
  onSelectPreset,
  onSelectTopic,
  onOpenPresetOverlay,
  onOpenTopicOverlay,
  onOpenNotes,
  onOpenTodos,
  onManualEntry,
  onOpenPomodoro,
  headerText,
  statusInfo,
  fullscreenMode = false,
  forceExpanded = false,
  onInteractionZoneChange,
  highlightSections,
  soundVolume,
  soundMuted,
  onSoundVolumeChange,
  onSoundMuteToggle,
  navbarAware,
  showCustomizationEntry = false,
  onOpenCustomization,
  interactionGuards,
}) => {
  const { pinned, setPinned } = useSessionSidebarPreference();
  const [hovering, setHovering] = useState(false);
  const [panelWidth, setPanelWidth] = useState(500);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
  const contentNodeRef = useRef<HTMLDivElement | null>(null);
  const topicPreview = useMemo(() => topics.slice(0, 4), [topics]);
  const presetPreview = useMemo(() => presets.slice(0, 4), [presets]);
  const computedForceExpanded = Boolean(forceExpanded);
  const isExpanded = pinned || hovering || isResizingSidebar || computedForceExpanded;
  const liveTopicName = selectedTopic?.name || 'No topic selected';
  const liveTopicEmoji = extractTopicEmoji(selectedTopic);
  const liveTopicAccent =
    selectedTopic && typeof selectedTopic.accent_color === 'string'
      ? resolveTopicAccentColor(selectedTopic.accent_color)
      : null;
  const workspaceItems = useMemo(() => {
    const items = [
      { id: 'notes', icon: IconNotes, label: 'Notes', helper: 'Capture thoughts', onClick: onOpenNotes, keyHint: 'N' },
      { id: 'todos', icon: IconListCheck, label: 'Tasks', helper: 'Session checklist', onClick: onOpenTodos, keyHint: 'T' },
    ];
    if (showCustomizationEntry && onOpenCustomization) {
      items.push({
        id: 'customization',
        icon: IconPalette,
        label: 'Customize',
        helper: 'Adjust layout & theme',
        onClick: onOpenCustomization,
        keyHint: 'U',
      });
    }
    return items;
  }, [onOpenCustomization, onOpenNotes, onOpenTodos, showCustomizationEntry]);

  const collapsedClusters = useMemo(
    () => [
      {
        id: 'context',
        label: 'Sessions',
        items: [
          { id: 'topics', icon: IconTag, label: 'Topic' },
          { id: 'time', icon: IconClock, label: 'Timer' },
        ],
      },
      {
        id: 'workspace',
        label: 'Workspace',
        items: [
          { id: 'notes', icon: IconNotes, label: 'Notes' },
          { id: 'tasks', icon: IconListCheck, label: 'Tasks' },
          ...(showCustomizationEntry ? [{ id: 'customization', icon: IconPalette, label: 'Layout' }] : []),
        ],
      },
      {
        id: 'environment',
        label: 'Environment',
        items: [
          { id: 'sound', icon: IconVolume, label: 'Sound' },
          { id: 'modes', icon: IconAdjustmentsAlt, label: 'Modes' },
          { id: 'spotify', icon: IconBrandSpotify, label: 'Spotify' },
        ],
      },
    ],
    [showCustomizationEntry],
  );

  const collapsedPaddingClass = fullscreenMode
    ? 'px-1.5 py-3'
    : isExpanded
      ? 'px-1.5 py-3'
      : 'px-0.5 py-3';
  const showCollapsedRail = !fullscreenMode;
  const collapsedWidth = fullscreenMode ? 0 : 68;
  const showPinControls = !fullscreenMode;
  const SidebarToggleIcon = pinned ? IconLayoutSidebarLeftCollapse : IconLayoutSidebarLeftExpand;
  const sidebarPinTooltip = pinned ? 'Unpin sessions sidebar' : 'Pin sessions sidebar';

  const collapsedIndicator = useMemo(() => {
    if (!statusInfo) return { label: 'Ready', value: null, color: 'bg-white/40' };
    const label = statusInfo.label;
    const base = label.toLowerCase();
    let color = 'bg-white/50';
    if (base.includes('focus')) color = 'bg-emerald-400';
    else if (base.includes('break')) color = 'bg-sky-400';
    else if (base.includes('pause')) color = 'bg-amber-400';
    return { label, value: statusInfo.value ?? null, color };
  }, [statusInfo]);

  const { isEditing, activeSurfaceId } = useCustomizationMode();
  const isCustomizationView = isEditing && activeSurfaceId === 'sessions';
  const spotifyConnection = useSpotifyConnection();
  const [spotifyOverlayOpen, setSpotifyOverlayOpen] = useState(false);
  const [spotifySelectionId, setSpotifySelectionId] = useState<string>(DEFAULT_SPOTIFY_COLLECTION.id);
  const [spotifyTrackId, setSpotifyTrackId] = useState<string>(DEFAULT_SPOTIFY_TRACK.id);
  const [spotifyVolume, setSpotifyVolume] = useState(0.65);
  const [spotifyIsPlaying, setSpotifyIsPlaying] = useState(false);
  const spotifySelection = useMemo<SpotifyFocusCollection>(
    () => SPOTIFY_FOCUS_COLLECTIONS.find((preset) => preset.id === spotifySelectionId) ?? DEFAULT_SPOTIFY_COLLECTION,
    [spotifySelectionId],
  );
  const spotifyActiveTrack = useMemo<SpotifyQuickTrack>(
    () => SPOTIFY_SAMPLE_TRACKS.find((track) => track.id === spotifyTrackId) ?? DEFAULT_SPOTIFY_TRACK,
    [spotifyTrackId],
  );
  const spotifyVolumePercent = Math.round(spotifyVolume * 100);
  const setSpotifyVolumeFromSlider = (_event: Event, next: number | number[], _activeThumb?: number) => {
    const numeric = Array.isArray(next) ? next[0] : next;
    if (typeof numeric === 'number' && Number.isFinite(numeric)) {
      setSpotifyVolume(Math.min(Math.max(numeric, 0), 100) / 100);
    }
  };
  const handleSpotifyNextTrack = () => {
    const list = SPOTIFY_SAMPLE_TRACKS;
    const currentIndex = list.findIndex((track) => track.id === spotifyActiveTrack.id);
    const nextIndex = (currentIndex + 1) % list.length;
    setSpotifyTrackId(list[nextIndex]?.id ?? spotifyActiveTrack.id);
  };
  const handleSpotifySelection = (selectionId: string) => {
    setSpotifySelectionId(selectionId);
    setSpotifyIsPlaying(true);
  };
  const spotifyFeatureAvailable = spotifyConnection.available;
  const openSpotifyOverlay = useCallback(() => {
    if (!spotifyFeatureAvailable) return;
    setSpotifyOverlayOpen(true);
  }, [spotifyFeatureAvailable]);
  const closeSpotifyOverlay = useCallback(() => setSpotifyOverlayOpen(false), []);
  const spotifyCollectionsPreview = SPOTIFY_FOCUS_COLLECTIONS.slice(0, 3);
  const spotifyConnected = spotifyFeatureAvailable && spotifyConnection.connected;
  const spotifyTitle = spotifyFeatureAvailable
    ? spotifyConnected
      ? spotifyActiveTrack.title
      : 'Bring Spotify into sessions'
    : 'Spotify focus is coming soon';
  const spotifySubtitle = spotifyFeatureAvailable
    ? spotifyConnected
      ? `${spotifySelection.title} • ${spotifyActiveTrack.artist}`
      : null
    : 'Plug in shortly to sync music with sessions.';
  const handleSpotifyConnectClick = useCallback(() => {
    if (!spotifyFeatureAvailable) return;
    if (!spotifyConnection) return;
    if (interactionGuards?.disableSpotify) return;
    if (spotifyConnected) {
      openSpotifyOverlay();
      return;
    }
    spotifyConnection.connect();
  }, [
    interactionGuards?.disableSpotify,
    openSpotifyOverlay,
    spotifyConnected,
    spotifyConnection,
    spotifyFeatureAvailable,
  ]);

  const handlePomodoroControlsClick = useCallback(() => {
    if (!onOpenPomodoro) return;
    if (interactionGuards?.disablePomodoro) return;
    onOpenPomodoro();
  }, [interactionGuards?.disablePomodoro, onOpenPomodoro]);

  const handleMouseLeave = () => {
    onInteractionZoneChange?.(false);
    if (!pinned && !isResizingSidebar && !computedForceExpanded) {
      setHovering(false);
    }
  };

  const handleMouseEnter = () => {
    onInteractionZoneChange?.(true);
    if (!isCustomizationView) {
      setHovering(true);
    }
  };

  const handlePinToggle = useCallback(() => {
    setPinned(!pinned);
  }, [pinned, setPinned]);

  useEffect(() => {
    if (isCustomizationView) {
      setPinned(false);
      setHovering(false);
      setIsResizingSidebar(false);
    }
  }, [isCustomizationView, setHovering, setIsResizingSidebar, setPinned]);

  useEffect(() => {
    if (fullscreenMode) {
      setPinned(false);
      setHovering(false);
    }
  }, [fullscreenMode, setHovering, setPinned]);

  useEffect(() => () => {
    onInteractionZoneChange?.(false);
  }, [onInteractionZoneChange]);

  useEffect(() => {
    if (isExpanded) return;
    if (!contentNodeRef.current) return;
    contentNodeRef.current.scrollTo({ top: 0 });
  }, [isExpanded]);

  const handleContentRef = useCallback((node: HTMLDivElement | null) => {
    contentNodeRef.current = node;
  }, []);

  const sidebarIsOpen = !isCustomizationView && isExpanded;
  const sidebarNavbarAware =
    typeof navbarAware === 'boolean' ? navbarAware : !isCustomizationView;

  return (
    <Fragment>
      <motion.div
        className="fixed left-0 top-0 z-[85] h-full overflow-hidden"
        initial={false}
        animate={{
          x: isCustomizationView ? "-115%" : 0,
          opacity: isCustomizationView ? 0 : 1,
        }}
        transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
        style={{ pointerEvents: isCustomizationView ? 'none' : 'auto' }}
      >
        <div onMouseLeave={handleMouseLeave} onMouseEnter={handleMouseEnter}>
          <SlideInSidebar
            isOpen={sidebarIsOpen}
            onClose={() => setPinned(false)}
            title=""
            showHeader={false}
            width="w-auto"
            position="left"
            keepMounted
            backdrop={false}
            docked
            collapsedWidth={collapsedWidth}
            resizable
            defaultWidthPx={panelWidth}
            minWidthPx={400}
            maxWidthPx={620}
            onWidthChange={setPanelWidth}
            onResizingChange={setIsResizingSidebar}
            className="border-r border-white/10 bg-[var(--color-bg-primary)]/95 text-white overflow-visible"
            paddingClassName={collapsedPaddingClass}
            hideWhenClosed={false}
            contentClassName={isExpanded ? 'pr-4' : 'overflow-hidden'}
            navbarAware={sidebarNavbarAware}
            contentRef={handleContentRef}
          >
            <div className="relative h-full">
              {showCollapsedRail && (
                <div
                  className={clsx(
                    `absolute inset-0 ${collapsedPaddingClass} transition-opacity duration-200`,
                    isExpanded ? 'pointer-events-none opacity-0' : 'opacity-100',
                  )}
                >
                  <div className="relative flex h-full flex-col items-center px-2 py-4 text-center text-white/60">
                    {showPinControls && (
                      <button
                        type="button"
                        onClick={handlePinToggle}
                        className={clsx(
                          'absolute top-0 right-3 flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white transition hover:border-white/30 hover:bg-white/10',
                          pinned && 'border-white/30 bg-white/10',
                        )}
                        aria-label={sidebarPinTooltip}
                      >
                        <SidebarToggleIcon size={18} />
                      </button>
                    )}

                    <div className="absolute top-[20%] right-2 mt-6 flex flex-col items-center gap-4">
                      {collapsedClusters.map((cluster, index) => (
                        <Fragment key={cluster.id}>
                          <div className="flex flex-col items-center gap-2">
                            {cluster.items.map((item) => {
                              const IconComponent = item.icon;
                              return (
                                <div
                                  key={item.id}
                                  className={clsx(
                                    'flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-white/70',
                                    cluster.id === 'context' && 'bg-white/10 text-white',
                                  )}
                                >
                                  <IconComponent size={18} />
                                </div>
                              );
                            })}
                          </div>
                          {index < collapsedClusters.length - 1 ? (
                            <span className="mx-auto block h-8 w-px rounded-full bg-white/10" />
                          ) : null}
                        </Fragment>
                      ))}
                    </div>

                    <div className="mt-auto flex flex-col items-center gap-1 text-[11px] text-white/70">
                      <span className={`h-2.5 w-2.5 rounded-full ${collapsedIndicator.color}`} />
                      <p className="leading-tight">{collapsedIndicator.label}</p>
                      {collapsedIndicator.value ? (
                        <p className="font-mono text-xs text-white/90">{collapsedIndicator.value}</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              )}

              <div
                className={clsx(
                  'flex h-full flex-col gap-6 pr-1 transition-opacity duration-200',
                  isExpanded ? 'opacity-100' : 'pointer-events-none opacity-0',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {showPinControls && (
                      <button
                        type="button"
                        onClick={handlePinToggle}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-white/70 transition hover:border-white/40 hover:text-white"
                      >
                        {pinned ? (
                          <IconLayoutSidebarLeftCollapse size={16} />
                        ) : (
                          <IconLayoutSidebarLeftExpand size={16} />
                        )}
                      </button>
                    )}
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-white/60">
                        Study Environment
                      </p>
                      <p className="text-xs text-white/60">Control every part of the session underneath.</p>
                    </div>
                  </div>
                  {showPinControls && (
                    <button
                      type="button"
                      onClick={handlePinToggle}
                      className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-white/70 transition hover:border-white/40 hover:text-white"
                    >
                      {pinned ? 'Pinned' : 'Pin'}
                    </button>
                  )}
                </div>

                <section className="relative rounded-[26px] border border-white/20 bg-gradient-to-br from-black/70 via-black/55 to-black/35 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.55)] ring-1 ring-[rgba(206,171,177,0.25)] backdrop-blur-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-white/70">
                        Current session
                      </p>
                      <p className="text-sm text-white/70">Status, topics & timing</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-white/60">
                      <span className={`h-2.5 w-2.5 rounded-full ${collapsedIndicator.color}`} />
                      <span>{collapsedIndicator.label}</span>
                      {collapsedIndicator.value ? (
                        <span className="font-mono text-white/80">{collapsedIndicator.value}</span>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    <div className="rounded-2xl border border-white/15 bg-black/30 p-4">
                      <div className="flex flex-col gap-2 text-sm text-white/70">
                        <div>
                          <p className="text-[11px] uppercase tracking-wide text-white/50">Current focus</p>
                          <p className="mt-1 text-2xl font-semibold text-white">{headerText}</p>
                          <p className="mt-1 flex items-center gap-2 text-base text-white/80">
                            {liveTopicEmoji ? <span className="text-lg leading-none">{liveTopicEmoji}</span> : null}
                            <span style={liveTopicAccent ? { color: liveTopicAccent } : undefined}>{liveTopicName}</span>
                          </p>
                        </div>
                        {statusInfo?.label && (
                          <div className="text-xs uppercase tracking-widest text-white/60">
                            <span>{statusInfo.label}</span>
                            {statusInfo.value ? (
                              <span className="ml-2 font-mono text-white/80">{statusInfo.value}</span>
                            ) : null}
                          </div>
                        )}
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={onOpenTopicOverlay}
                          className="flex flex-1 items-center justify-between rounded-xl border border-white/15 px-3 py-2 text-sm text-white/80 transition hover:border-white/40 hover:bg-white/5"
                        >
                          <span>Choose topic</span>
                          <IconChevronRight size={16} />
                        </button>
                        {onManualEntry && (
                          <button
                            type="button"
                            onClick={onManualEntry}
                            className="flex flex-1 items-center justify-center rounded-xl border border-white/15 px-3 py-2 text-sm text-white/80 transition hover:border-white/40 hover:bg-white/5"
                          >
                            <IconEdit size={16} className="mr-2" />
                            Manual entry
                          </button>
                        )}
                        {onOpenPomodoro && (
                          <button
                            type="button"
                            onClick={handlePomodoroControlsClick}
                            disabled={interactionGuards?.disablePomodoro}
                            className={clsx(
                              'flex flex-1 items-center justify-center rounded-xl border px-3 py-2 text-sm transition',
                              interactionGuards?.disablePomodoro
                                ? 'border-white/10 bg-white/5 text-white/40 cursor-not-allowed'
                                : 'border-white/15 text-white/80 hover:border-white/40 hover:bg-white/5',
                            )}
                          >
                            <IconAdjustmentsAlt size={16} className="mr-2" />
                            Start Pomodoro
                          </button>
                        )}
                      </div>
                    </div>

                    <div
                      className={clsx(
                        'rounded-2xl border border-white/10 bg-white/5 p-4',
                        highlightSections?.topics && 'ring-2 ring-[#CEABB1]/70',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.3em] text-white/50">Topics</p>
                        </div>
                        <button
                          type="button"
                          onClick={onOpenTopicOverlay}
                          className="text-xs font-semibold text-white/70 hover:text-white"
                        >
                          Manage
                        </button>
                      </div>
                      <div className="mt-3 space-y-2">
                        {topicsLoading ? (
                          <p className="text-sm text-white/60">Loading topics…</p>
                        ) : topicPreview.length === 0 ? (
                          <p className="text-sm text-white/60">
                            No topics yet — or{' '}
                            <Link
                              href="/topics"
                              className="font-semibold text-[#CEABB1] underline-offset-2 hover:underline"
                            >
                              create a topic here
                            </Link>
                          </p>
                        ) : (
                          topicPreview.map((topic) => {
                            const accentColor =
                              typeof topic.accent_color === 'string'
                                ? resolveTopicAccentColor(topic.accent_color)
                                : null;
                            const accentBackground = accentColor ? topicAccentToRgba(accentColor, 0.12) : null;
                            const topicEmoji = extractTopicEmoji(topic);
                            return (
                              <button
                                type="button"
                                key={topic.topic_id ?? topic.name}
                                onClick={() => onSelectTopic(topic)}
                                className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-left text-sm text-white/80 transition hover:border-white/40 hover:bg-white/10"
                                style={accentColor ? { borderColor: accentColor } : undefined}
                              >
                                <span
                                  className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/10 text-base"
                                  style={
                                    accentColor
                                      ? {
                                        backgroundColor: accentBackground ?? undefined,
                                        color: accentColor,
                                      }
                                      : undefined
                                  }
                                >
                                  {topicEmoji || <IconTag size={16} />}
                                </span>
                                <span className="truncate">{topic.name}</span>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div
                      className={clsx(
                        'rounded-2xl border border-white/10 bg-white/5 p-4',
                        highlightSections?.time && 'ring-2 ring-[#CEABB1]/70',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[11px] uppercase tracking-[0.3em] text-white/50">Time presets</p>
                        </div>
                        <button
                          type="button"
                          onClick={onOpenPresetOverlay}
                          className="text-xs font-semibold text-white/70 hover:text-white"
                        >
                          Manage
                        </button>
                      </div>
                      {presetPreview.length === 0 ? (
                        <p className="mt-3 text-sm text-white/60">
                          No presets yet. Use Manage to add one.
                        </p>
                      ) : (
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {presetPreview.map((preset) => (
                            <button
                              key={preset.value}
                              type="button"
                              onClick={() => onSelectPreset(preset.value)}
                              className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-left text-sm text-white transition hover:border-white/40 hover:bg-white/10"
                            >
                              <IconStopwatch size={16} />
                              <span className="truncate">{preset.label}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                <section className="rounded-[28px] border border-white/10 bg-white/5 p-5">
                  <div className="flex flex-col gap-1">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-white/60">
                      Workspace tools
                    </p>
                  </div>
                  <div className="mt-4 space-y-2">
                    {workspaceItems.map((item) => {
                      const button = (
                        <button
                          type="button"
                          onClick={item.onClick}
                          disabled={!item.onClick}
                          className={clsx(
                            'flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-left transition',
                            item.onClick
                              ? 'hover:border-white/40 hover:bg-white/10'
                              : 'cursor-not-allowed opacity-40',
                          )}
                        >
                          <item.icon size={18} className="text-white/70" />
                          <div>
                            <p className="text-sm font-semibold text-white">{item.label}</p>
                            <p className="text-xs text-white/60">{item.helper}</p>
                          </div>
                        </button>
                      );
                      if (!item.keyHint) {
                        return (
                          <React.Fragment key={item.id}>
                            {button}
                          </React.Fragment>
                        );
                      }
                      return (
                        <CustomTooltip
                          key={item.id}
                          content={`Press ${item.keyHint} to toggle`}
                          placement="top"
                        >
                          {button}
                        </CustomTooltip>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-[28px] border border-white/10 bg-black/30 p-5 space-y-4">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-white/50">
                      Environment & modes
                    </p>
                  </div>
                  <div className="space-y-4">
                    <div className="rounded-2xl border border-white/10 bg-black/40 p-4">
                      <p className="text-xs text-white/60">Adjust timer tones & effects.</p>
                      <div className="mt-3">
                        <CustomSoundSlider
                          value={soundVolume}
                          muted={Boolean(soundMuted)}
                          onChange={onSoundVolumeChange}
                          onMuteToggle={onSoundMuteToggle}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-black/25 p-4">
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm font-semibold text-white">Focus modes</p>
                          <p className="text-xs text-white/60">Switch to guided Pomodoro cycles.</p>
                        </div>
                        <button
                          type="button"
                          onClick={handlePomodoroControlsClick}
                          disabled={!onOpenPomodoro || interactionGuards?.disablePomodoro}
                          className={clsx(
                            'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition',
                            !onOpenPomodoro || interactionGuards?.disablePomodoro
                              ? 'cursor-not-allowed border-white/10 text-white/40 opacity-60'
                              : 'border-white/20 text-white hover:border-white/40 hover:bg-white/10',
                          )}
                        >
                          <IconAdjustmentsAlt size={14} />
                          Configure
                        </button>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/5 p-4">

                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="rounded-2xl bg-[#1DB954]/10 p-2 text-[#1DB954]">
                            <IconBrandSpotify size={18} />
                          </div>
                          <div>
                            <p className="text-xs uppercase tracking-wide text-white/60">Spotify focus</p>
                            <p className="text-sm font-semibold text-white">{spotifyTitle}</p>
                            {spotifySubtitle ? (
                              <p className="text-xs text-white/60">{spotifySubtitle}</p>
                            ) : null}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleSpotifyConnectClick}
                          disabled={!spotifyFeatureAvailable || interactionGuards?.disableSpotify}
                          className={clsx(
                            'rounded-full border px-3 py-1 text-xs font-semibold transition',
                            !spotifyFeatureAvailable || interactionGuards?.disableSpotify
                              ? 'cursor-not-allowed border-white/10 text-white/40 opacity-50'
                              : 'border-white/15 text-white/80 hover:border-white/40 hover:bg-white/10',
                          )}
                        >
                          {!spotifyFeatureAvailable ? 'Coming soon' : spotifyConnected ? 'Open' : 'Connect'}
                        </button>
                      </div>
                      {spotifyConnected ? (
                        <div className="mt-4 space-y-3">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSpotifyIsPlaying((prev) => !prev)}
                                className={clsx(
                                  'rounded-full border p-2 transition',
                                  spotifyIsPlaying
                                    ? 'border-emerald-400 bg-emerald-400/10 text-emerald-300'
                                    : 'border-white/15 text-white/80 hover:border-white/40 hover:bg-white/10',
                                )}
                                aria-label={spotifyIsPlaying ? 'Pause Spotify preview' : 'Play Spotify preview'}
                              >
                                {spotifyIsPlaying ? <IconPlayerPause size={16} /> : <IconPlayerPlay size={16} />}
                              </button>
                              <button
                                type="button"
                                onClick={handleSpotifyNextTrack}
                                className="rounded-full border border-white/15 p-2 text-white/80 transition hover:border-white/40 hover:bg-white/10"
                                aria-label="Next Spotify suggestion"
                              >
                                <IconPlayerTrackNext size={16} />
                              </button>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-white/60">
                              <span className="font-semibold text-white/70">Vol</span>
                              <CustomSlider
                                value={spotifyVolumePercent}
                                min={0}
                                max={100}
                                step={1}
                                onChange={setSpotifyVolumeFromSlider}
                                sx={{ width: 120, color: '#1DB954' }}
                              />
                              <span className="font-mono text-white/80">{spotifyVolumePercent}%</span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {spotifyCollectionsPreview.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => handleSpotifySelection(preset.id)}
                                className={clsx(
                                  'rounded-full px-3 py-1 text-xs font-semibold transition',
                                  spotifySelection.id === preset.id
                                    ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-300/30'
                                    : 'border border-white/15 text-white/70 hover:border-white/40 hover:bg-white/10',
                                )}
                              >
                                {preset.title}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={openSpotifyOverlay}
                              className="rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-white/80 transition hover:border-white/40 hover:bg-white/10"
                            >
                              More
                            </button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </SlideInSidebar>
        </div>
      </motion.div>
      {spotifyFeatureAvailable ? (
        <SpotifyFocusOverlay
          isOpen={spotifyOverlayOpen}
          onClose={closeSpotifyOverlay}
          connection={spotifyConnection}
          selection={spotifySelection}
          onSelectionChange={(next) => handleSpotifySelection(next.id)}
          volume={spotifyVolume}
          onVolumeChange={setSpotifyVolume}
          isPlaying={spotifyIsPlaying}
          onTogglePlay={() => setSpotifyIsPlaying((prev) => !prev)}
          activeTrackId={spotifyActiveTrack.id}
          onTrackSelect={setSpotifyTrackId}
        />
      ) : null}
    </Fragment>
  );
};

export default SessionsSidebar;
