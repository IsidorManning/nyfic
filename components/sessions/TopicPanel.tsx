"use client";

import React, { useMemo, type ReactNode } from "react";
import clsx from "clsx";
import type { SelectChangeEvent } from "@mui/material/Select";
import { LoadingIndicator, CustomDropdown } from "@/components/ui";
import type { TopicRecord } from "@/lib/hooks/useTopics";
import type { TopicSortPreference } from "@/lib/timer/context/hooks/useTopicSortPreference";
import { resolveTopicAccentColor, extractTopicEmoji } from "@/lib/topics/presentation";
import type { OptionValue } from "@/components/ui/CustomDropdown";

type EmojiCarrier = { emoji?: string | null };

type TopicPanelProps = {
  topics: TopicRecord[];
  loading: boolean;
  onSelect: (topic: TopicRecord) => void;
  sortPreference: TopicSortPreference;
  onSortPreferenceChange: (preference: TopicSortPreference) => void;
};

const sortFieldOptions = [
  { value: "updated_at", label: "Most Recent Studied" },
  { value: "total_study_time", label: "Most Studied" },
  { value: "name", label: "Alphabetical" },
];

const sortDirectionOptions = [
  { value: "desc", label: "Descending" },
  { value: "asc", label: "Ascending" },
];

const TopicPanel: React.FC<TopicPanelProps> = ({
  topics,
  loading,
  onSelect,
  sortPreference,
  onSortPreferenceChange,
}) => {
  const topFourIds = useMemo(() => {
    const ids = new Set<string>();
    topics.slice(0, 4).forEach((topic, index) => {
      const key =
        (topic.id ?? topic.topic_id ?? topic.name ?? String(index)).toString();
      ids.add(key);
    });
    return ids;
  }, [topics]);

  const handleFieldChange = (
    event: SelectChangeEvent<OptionValue>,
    _child: ReactNode,
  ) => {
    const field = event.target.value as TopicSortPreference["field"];
    onSortPreferenceChange({ ...sortPreference, field });
  };

  const handleDirectionChange = (
    event: SelectChangeEvent<OptionValue>,
    _child: ReactNode,
  ) => {
    const direction = event.target.value as TopicSortPreference["direction"];
    onSortPreferenceChange({ ...sortPreference, direction });
  };

  return (
    <div className="w-full max-w-md space-y-4 p-3">
      <div>
        <h3 className="text-white text-sm font-bold">Select Topic</h3>
        <p className="text-white/60 text-xs">
          The top four results appear inside the Sessions sidebar.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <CustomDropdown
          label="Sort by"
          value={sortPreference.field}
          options={sortFieldOptions}
          onChange={handleFieldChange}
        />
        <CustomDropdown
          label="Direction"
          value={sortPreference.direction}
          options={sortDirectionOptions}
          onChange={handleDirectionChange}
        />
      </div>

      <div className="max-h-[320px] space-y-1 overflow-y-auto pr-1">
        {loading ? (
          <div className="py-6 text-center">
            <LoadingIndicator message="Loading topics" />
          </div>
        ) : topics.length === 0 ? (
          <p className="text-center text-sm text-white/60">
            No topics yet. Create one to get started.
          </p>
        ) : (
          topics.map((topic, index) => {
            const key =
              (topic.id ?? topic.topic_id ?? topic.name ?? String(index)).toString();
            const isPinned = topFourIds.has(key);
            const accentColor =
              typeof topic.accent_color === "string"
                ? resolveTopicAccentColor(topic.accent_color)
                : null;
            const topicEmoji = extractTopicEmoji(topic as unknown as EmojiCarrier);

            // ✅ Safely derive a string label for `field`
            const fieldLabel =
              typeof topic.field === "string"
                ? topic.field
                : topic.field != null
                  ? String(topic.field)
                  : null;

            return (
              <button
                key={key}
                onClick={() => onSelect(topic)}
                className={clsx(
                  "flex w-full items-center justify-between rounded-2xl border border-white/10 px-3 py-2 text-left transition hover:border-white/30 hover:bg-white/5 cursor-pointer",
                  isPinned && "border-white/40 bg-white/5",
                )}
              >
                <div>
                  <p
                    className="text-sm font-semibold text-white flex items-center gap-2"
                    style={accentColor ? { color: accentColor } : undefined}
                  >
                    {topicEmoji ? (
                      <span className="text-base leading-none">{topicEmoji}</span>
                    ) : null}
                    <span>{topic.name || "Untitled topic"}</span>
                  </p>
                  {fieldLabel && (
                    <p className="text-xs text-white/60">{fieldLabel}</p>
                  )}
                </div>
                {isPinned ? (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-white/70">
                    Sidebar
                  </span>
                ) : (
                  <span className="text-xs text-white/40">#{index + 1}</span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default TopicPanel;
