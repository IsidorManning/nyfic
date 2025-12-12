"use client";

import React, { useMemo, useState, useCallback, useEffect } from 'react';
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
  IconApps,
  IconPalette,
  IconVolume,
} from '@tabler/icons-react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { useSessionSidebarPreference } from '@/lib/timer/context/hooks/useSessionSidebarPreference';
import { motion } from 'framer-motion';
import { useCustomizationMode } from '@/lib/CustomizationModeContext';
import type { TopicRecord } from '@/lib/hooks/useTopics';
import CustomTooltip from '@/components/CustomTooltip';
import { resolveTopicAccentColor, topicAccentToRgba, extractTopicEmoji } from '@/lib/topics/presentation';
import { PinkHolo, CustomSoundSlider } from '@/components/ui';

type Preset = { label: string; value: number };
type Topic = TopicRecord & { emoji?: string | null };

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
}) => {
  const { pinned, setPinned } = useSessionSidebarPreference();
  const [hovering, setHovering] = useState(false);
  const [panelWidth, setPanelWidth] = useState(400);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);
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
      { id: 'manual', icon: IconEdit, label: 'Manual entry', helper: 'Set custom time', onClick: onManualEntry },
    ];
    if (showCustomizationEntry && onOpenCustomization) {
      items.push({
        id: 'customization',
        icon: IconPalette,
        label: 'Customize',
        helper: 'Adjust layout & theme',
        onClick: onOpenCustomization,
      });
    }
    return items;
  }, [onManualEntry, onOpenCustomization, onOpenNotes, onOpenTodos, showCustomizationEntry]);

  const collapsedFeatureIcons = useMemo(
    () => [
      { id: 'topics', icon: IconTag, label: 'Topics' },
      { id: 'time', icon: IconClock, label: 'Time' },
      { id: 'workspace', icon: IconApps, label: 'Workspace' },
      { id: 'notes', icon: IconNotes, label: 'Notes' },
      { id: 'tasks', icon: IconListCheck, label: 'Tasks' },
      { id: 'customization', icon: IconPalette, label: 'Customize' },
      { id: 'sound', icon: IconVolume, label: 'Sound' },
    ],
    [],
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

  const handleMouseLeave = () => {
    onInteractionZoneChange?.(false);
    if (!pinned && !isResizingSidebar && !computedForceExpanded) {
      setHovering(false);
    }
  };

  const handleMouseEnter = () => {
    onInteractionZoneChange?.(true);
    if (!isCustomizationView && !computedForceExpanded) {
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

  const sidebarIsOpen = !isCustomizationView && isExpanded;
  const sidebarNavbarAware =
    typeof navbarAware === 'boolean' ? navbarAware : !isCustomizationView;

  return (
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
          minWidthPx={300}
          maxWidthPx={520}
          onWidthChange={setPanelWidth}
          onResizingChange={setIsResizingSidebar}
          className="border-r border-white/10 bg-[var(--color-bg-primary)]/95 text-white overflow-visible"
          paddingClassName={collapsedPaddingClass}
          hideWhenClosed={false}
          contentClassName={isExpanded ? 'pr-4' : 'overflow-hidden'}
          navbarAware={sidebarNavbarAware}
        >
          <div className="relative h-full">
            {showCollapsedRail && (
              <div
                className={clsx(
                  `absolute inset-0 ${collapsedPaddingClass} transition-opacity duration-200`,
                  isExpanded ? 'pointer-events-none opacity-0' : 'opacity-100',
                )}
              >
                <div className="relative h-full">
                  <div className="flex h-full flex-col items-center px-2 py-4">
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

                    <div className="mt-4 flex flex-col items-center gap-3 absolute top-25 right-3.5">
                      {collapsedFeatureIcons.map((feature) => {
                        const IconComponent = feature.icon;
                        return (
                          <span key={feature.id} className="flex h-9 w-9 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white/70 transition hover:border-white/30 hover:bg-white/10">
                            <IconComponent size={18} className="text-white/70" />
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex-1" />

                    <div className="flex flex-col items-center gap-1 text-[11px] text-white/70">
                      <span className={`h-2.5 w-2.5 rounded-full ${collapsedIndicator.color}`} />
                      <p className="leading-tight">{collapsedIndicator.label}</p>
                      {collapsedIndicator.value ? (
                        <p className="font-mono text-xs text-white/90">{collapsedIndicator.value}</p>
                      ) : null}
                    </div>
                  </div>

                  <CustomTooltip content="Press S (fullscreen) to toggle the sidebar" placement="right">
                    <button
                      type="button"
                      onClick={() => setHovering(true)}
                      onFocus={() => setHovering(true)}
                      className="absolute right-0 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-2xl border border-white/20 bg-white/5 text-white/70 transition hover:border-white/40 hover:bg-white/10"
                      aria-label="Expand sessions sidebar"
                    >
                      <IconChevronRight size={18} />
                    </button>
                  </CustomTooltip>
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
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/60">
                    Sessions
                  </p>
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


              <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-white/60">Current focus</p>
                <p className="mt-2 text-lg font-semibold">{headerText}</p>
                <p className="text-sm text-white/70 flex items-center gap-2">
                  {liveTopicEmoji ? <span className="text-lg leading-none">{liveTopicEmoji}</span> : null}
                  <span style={liveTopicAccent ? { color: liveTopicAccent } : undefined}>{liveTopicName}</span>
                </p>
                {statusInfo?.label && (
                  <p className="mt-2 text-xs uppercase tracking-wide text-white/50">
                    {statusInfo.label}
                    {statusInfo.value ? (
                      <span className="ml-2 font-mono text-white/80">{statusInfo.value}</span>
                    ) : null}
                  </p>
                )}
                <button
                  type="button"
                  onClick={onOpenTopicOverlay}
                  className="mt-4 flex w-full items-center justify-between rounded-xl border border-white/15 px-3 py-2 text-sm text-white/80 transition hover:border-white/40 hover:text-white"
                >
                  <span>Change topic</span>
                  <IconChevronRight size={16} />
                </button>
              </section>

              <PinkHolo active={Boolean(highlightSections?.topics)}>
                <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                      Topics
                    </p>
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
                            className="flex items-center gap-2 rounded-2xl border border-white/10 px-3 py-2 text-left text-sm text-white/80 transition hover:border-white/40 hover:bg-white/5"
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
                </section>
              </PinkHolo>

              <PinkHolo active={Boolean(highlightSections?.time)}>
                <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                      Time presets
                    </p>
                    <button
                      type="button"
                      onClick={onOpenPresetOverlay}
                      className="text-xs font-semibold text-white/70 hover:text-white"
                    >
                      Manage
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] uppercase tracking-wide text-white/40">
                    Top 4 presets shown
                  </p>
                  {presetPreview.length === 0 ? (
                    <p className="mt-2 text-sm text-white/60">
                      No presets yet. Use Manage to add one.
                    </p>
                  ) : (
                    <div className="mt-2 grid grid-cols-2 gap-2">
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
                </section>
              </PinkHolo>

              <section>
                <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                  Workspace
                </p>
                <div className="mt-3 space-y-2">
                  {workspaceItems.map((item) => {
                    const button = (
                      <button
                        type="button"
                        onClick={item.onClick}
                        disabled={!item.onClick}
                        className={clsx(
                          'flex w-full items-center gap-3 rounded-2xl border border-white/10 px-3 py-2 text-left transition',
                          item.onClick
                            ? 'hover:border-white/40 hover:bg-white/5'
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

              <section className="space-y-2">
                <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                  Focus modes
                </p>
                <button
                  type="button"
                  onClick={onOpenPomodoro}
                  disabled={!onOpenPomodoro}
                  className={clsx(
                    'flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-left transition',
                    onOpenPomodoro
                      ? 'hover:border-white/40 hover:bg-white/10'
                      : 'cursor-not-allowed opacity-40',
                  )}
                >
                  <IconAdjustmentsAlt size={18} className="text-white/70" />
                  <div>
                    <p className="text-sm font-semibold text-white">Pomodoro</p>
                    <p className="text-xs text-white/60">Configure cycles & breaks</p>
                  </div>
                </button>
              </section>

              <section className="space-y-3">
                <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                  Sound
                </p>
                <CustomSoundSlider
                  value={soundVolume}
                  muted={Boolean(soundMuted)}
                  onChange={onSoundVolumeChange}
                  onMuteToggle={onSoundMuteToggle}
                />
              </section>
            </div>
          </div>
        </SlideInSidebar>
      </div>
    </motion.div>
  );
};

export default SessionsSidebar;
