"use client";

import React, { useMemo, useState, useCallback, useEffect } from 'react';
import clsx from 'clsx';
import {
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconClock,
  IconNotes,
  IconListCheck,
  IconEdit,
  IconChevronRight,
  IconBook,
  IconBrush,
  IconAdjustmentsAlt,
} from '@tabler/icons-react';
import SlideInSidebar from '@/components/SlideInSidebar';
import CustomTooltip from '@/components/CustomTooltip';
import { useSessionSidebarPreference } from '@/lib/timer/context/hooks/useSessionSidebarPreference';
import { motion } from 'framer-motion';
import { useCustomizationMode } from '@/lib/CustomizationModeContext';

type Preset = { label: string; value: number };
type Topic = { name?: string; topic_id?: string };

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
  onOpenCustomization?: () => void;
  headerText: string;
  statusInfo?: { label: string; value?: string | null } | null;
};

const formatPresetLabel = (seconds: number) => {
  if (seconds % 3600 === 0) {
    const hours = Math.round(seconds / 3600);
    return `${hours}h`;
  }
  const minutes = Math.round(seconds / 60);
  return `${minutes}m`;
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
  onOpenCustomization,
  headerText,
  statusInfo,
}) => {
  const { pinned, setPinned } = useSessionSidebarPreference();
  const [hovering, setHovering] = useState(false);
  const [panelWidth, setPanelWidth] = useState(360);
  const compactPresets = presets.slice(0, 3);
  const topicPreview = useMemo(() => topics.slice(0, 4), [topics]);
  const collapsedTopics = useMemo(() => topicPreview.slice(0, 2), [topicPreview]);
  const isExpanded = pinned || hovering;
  const liveTopicName = selectedTopic?.name || 'No topic selected';
  const workspaceItems = useMemo(
    () => [
      { id: 'notes', icon: IconNotes, label: 'Notes', helper: 'Capture thoughts', onClick: onOpenNotes },
      { id: 'todos', icon: IconListCheck, label: 'Tasks', helper: 'Session checklist', onClick: onOpenTodos },
      { id: 'manual', icon: IconEdit, label: 'Manual entry', helper: 'Set custom time', onClick: onManualEntry },
    ],
    [onManualEntry, onOpenNotes, onOpenTodos],
  );

  const handleTriggerHover = () => {
    setHovering(true);
  };

  const handleMouseLeave = () => {
    if (!pinned) {
      setHovering(false);
    }
  };

  const handlePinToggle = useCallback(() => {
    setPinned((prev) => !prev);
  }, [setPinned]);

  const { isEditing, activeSurfaceId } = useCustomizationMode();
  const isCustomizationView = isEditing && activeSurfaceId === 'sessions';

  useEffect(() => {
    if (isCustomizationView) {
      setPinned(false);
      setHovering(false);
    }
  }, [isCustomizationView, setPinned]);

  const sidebarIsOpen = !isCustomizationView && isExpanded;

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
      <div onMouseLeave={handleMouseLeave} onMouseEnter={() => isExpanded && setHovering(true)}>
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
          collapsedWidth={68}
          resizable
          defaultWidthPx={panelWidth}
          minWidthPx={300}
          maxWidthPx={520}
          onWidthChange={setPanelWidth}
          className="border-r border-white/10 bg-[var(--color-bg-primary)]/95 px-1.5 py-3 text-white overflow-visible"
          hideWhenClosed={false}
          contentClassName={isExpanded ? 'pr-4' : 'overflow-hidden'}
          navbarAware={!isCustomizationView}
        >
          <div className="relative h-full">
            <div
              className={clsx(
                'absolute inset-0 flex h-full flex-col px-1 py-3 transition-opacity duration-200',
                isExpanded ? 'pointer-events-none opacity-0' : 'opacity-100',
              )}
            >
              <div className="flex flex-col items-center gap-4">
                <CustomTooltip title={pinned ? 'Unpin sidebar' : 'Pin sidebar'}>
                  <button
                    type="button"
                    onClick={handlePinToggle}
                    onMouseEnter={handleTriggerHover}
                    className={clsx(
                      'flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-white transition hover:border-white/30 hover:bg-white/10',
                      pinned && 'border-white/30 bg-white/10',
                    )}
                  >
                    {pinned ? (
                      <IconLayoutSidebarLeftCollapse size={18} />
                    ) : (
                      <IconLayoutSidebarLeftExpand size={18} />
                    )}
                  </button>
                </CustomTooltip>
              </div>

              <div className="mt-3 flex-1 space-y-3 overflow-y-auto overflow-x-hidden text-center text-[9px] font-semibold uppercase tracking-[0.25em] text-white/60">
                <div className="space-y-1">
                  <span className="px-1 text-[7px] tracking-[0.2em] text-white/60">Presets</span>
                  <div className="flex flex-col items-center gap-1">
                    {compactPresets.map((preset) => (
                      <CustomTooltip key={preset.value} title={preset.label}>
                        <button
                          type="button"
                          onClick={() => onSelectPreset(preset.value)}
                          className="flex h-9 w-9 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-[10px] text-white transition hover:border-white/40 hover:bg-white/10"
                        >
                          {formatPresetLabel(preset.value)}
                        </button>
                      </CustomTooltip>
                    ))}
                    <button
                      type="button"
                      onClick={onOpenPresetOverlay}
                      className="text-[7px] tracking-[0.2em] text-white/70 hover:text-white"
                    >
                      ALL
                    </button>
                  </div>
                </div>

                <div className="mx-auto mt-2 mb-3 h-px w-6 bg-white/15" />

                <div className="space-y-1">
                  <span className="px-1 text-[7px] tracking-[0.2em] text-white/60">Topic</span>
                  <div className="flex flex-col items-center gap-1">
                    {collapsedTopics.length === 0 ? (
                      <button
                        type="button"
                        onClick={onOpenTopicOverlay}
                        className="flex h-9 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-1 text-[7px] leading-tight text-white/70 transition hover:border-white/40 hover:bg-white/10"
                      >
                        NO TOPICS
                      </button>
                    ) : (
                      collapsedTopics.map((topic) => {
                        const isActive =
                          (topic.topic_id && topic.topic_id === selectedTopic?.topic_id) ||
                          (!topic.topic_id && topic.name === selectedTopic?.name);
                        return (
                          <CustomTooltip key={topic.topic_id ?? topic.name} title={topic.name ?? 'Topic'}>
                            <button
                              type="button"
                              onClick={() => onSelectTopic(topic)}
                              className={clsx(
                                'flex h-9 w-12 items-center justify-center rounded-2xl border border-white/15 bg-white/5 px-1 text-[7px] leading-tight text-white transition hover:border-white/40 hover:bg-white/10',
                                isActive && 'border-white/40 text-white',
                              )}
                            >
                              <span className="line-clamp-2 text-center">{topic.name}</span>
                            </button>
                          </CustomTooltip>
                        );
                      })
                    )}
                    <button
                      type="button"
                      onClick={onOpenTopicOverlay}
                      className="text-[7px] tracking-[0.2em] text-white/70 hover:text-white"
                    >
                      ALL
                    </button>
                  </div>
                </div>

                <div className="mx-auto mt-2 mb-3 h-px w-6 bg-white/15" />

                <div className="space-y-1">
                  <span className="px-1 text-[7px] tracking-[0.2em] text-white/60">Workspace</span>
                  <div className="flex flex-col items-center gap-1.5">
                    {workspaceItems.map((item) => (
                      <div key={item.id} className="flex flex-col items-center gap-1">
                        <CustomTooltip title={item.label}>
                          <button
                            type="button"
                            onClick={item.onClick}
                            disabled={!item.onClick}
                            className={clsx(
                              'flex h-9 w-9 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-white transition',
                              item.onClick
                                ? 'hover:border-white/40 hover:bg-white/10'
                                : 'cursor-not-allowed opacity-40',
                            )}
                          >
                            <item.icon size={15} />
                          </button>
                        </CustomTooltip>
                        <span className="text-[7px] tracking-[0.2em] text-white/70">{item.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onMouseEnter={handleTriggerHover}
                className="mt-3 flex flex-col items-center gap-1 text-white/60"
              >
                <span className="text-[8px] uppercase tracking-[0.2em]">Expand</span>
                <IconChevronRight size={18} />
              </button>
            </div>

            <div
              className={clsx(
                'flex h-full flex-col gap-6 pr-1 transition-opacity duration-200',
                isExpanded ? 'opacity-100' : 'pointer-events-none opacity-0',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePinToggle}
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-white/70 transition hover:border-white/40 hover:text-white"
                  >
                    {pinned ? <IconLayoutSidebarLeftCollapse size={16} /> : <IconLayoutSidebarLeftExpand size={16} />}
                  </button>
                  <p className="text-xs font-semibold uppercase tracking-wide text-white/60">
                    Sessions
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handlePinToggle}
                  className="rounded-full border border-white/10 px-3 py-1 text-[11px] text-white/70 transition hover:border-white/40 hover:text-white"
                >
                  {pinned ? 'Pinned' : 'Pin'}
                </button>
              </div>


              <section className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-wide text-white/60">Current focus</p>
                <p className="mt-2 text-lg font-semibold">{headerText}</p>
                <p className="text-sm text-white/70">{liveTopicName}</p>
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

              <section>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                    Quick presets
                  </p>
                  <button
                    type="button"
                    onClick={onOpenPresetOverlay}
                    className="text-xs font-semibold text-white/70 hover:text-white"
                  >
                    Browse all
                  </button>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {presets.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => onSelectPreset(preset.value)}
                      className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-left text-sm text-white transition hover:border-white/40 hover:bg-white/10"
                    >
                      <IconClock size={16} />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section>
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
                    <p className="text-sm text-white/60">No topics yet</p>
                  ) : (
                    topicPreview.map((topic) => (
                      <button
                        type="button"
                        key={topic.topic_id ?? topic.name}
                        onClick={() => onSelectTopic(topic)}
                        className="flex items-center gap-2 rounded-2xl border border-white/10 px-3 py-2 text-left text-sm text-white/80 transition hover:border-white/40 hover:bg-white/5"
                      >
                        <IconBook size={16} />
                        <span className="truncate">{topic.name}</span>
                      </button>
                    ))
                  )}
                </div>
              </section>

              <section>
                <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                  Workspace
                </p>
                <div className="mt-3 space-y-2">
                  {workspaceItems.map((item) => (
                    <button
                      key={item.id}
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
                  ))}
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

              <section className="space-y-2">
                <p className="text-sm font-semibold uppercase tracking-wide text-white/60">
                  Personalize
                </p>
                <button
                  type="button"
                  onClick={onOpenCustomization}
                  disabled={!onOpenCustomization}
                  className={clsx(
                    'flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-3 py-3 text-left transition',
                    onOpenCustomization
                      ? 'hover:border-white/40 hover:bg-white/10'
                      : 'cursor-not-allowed opacity-40',
                  )}
                >
                  <IconBrush size={18} className="text-white/70" />
                  <div>
                    <p className="text-sm font-semibold text-white">Timer skin</p>
                    <p className="text-xs text-white/60">Backgrounds, colors & fonts</p>
                  </div>
                </button>
              </section>

            </div>
          </div>
        </SlideInSidebar>
      </div>
    </motion.div>
  );
};

export default SessionsSidebar;
