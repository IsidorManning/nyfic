"use client";
import React, { useEffect, useMemo, useState } from "react";
import { CustomButton, CustomTextField, CustomToggle, CustomDropdown } from "@/components/ui";

export type DateRangeKey = 'week' | 'month' | 'six' | 'all';

export type HistoryFiltersValue = {
  range: DateRangeKey;
  topicId: string | null;
  q: string;
  onlyPomodoro: boolean;
  onlyInterrupted: boolean;
};

type Props = {
  topics: Array<{ id: string; name: string }>;
  value: HistoryFiltersValue;
  onChange: (next: HistoryFiltersValue) => void;
  lockedRanges?: DateRangeKey[];
  onLockedRangeSelect?: (range: DateRangeKey) => void;
};

const ranges: { key: DateRangeKey; label: string }[] = [
  { key: 'week', label: 'Last week' },
  { key: 'month', label: 'Last month' },
  { key: 'six', label: 'Last 6 months' },
  { key: 'all', label: 'All time' },
];

export default function HistoryFilters({ topics, value, onChange, lockedRanges = [], onLockedRangeSelect }: Props) {
  const [localQ, setLocalQ] = useState(value.q || "");

  // debounce q changes
  useEffect(() => {
    const t = setTimeout(() => {
      if (localQ !== value.q) onChange({ ...value, q: localQ });
    }, 300);
    return () => clearTimeout(t);
  }, [localQ, onChange, value]);

  const handleRangeClick = (key: DateRangeKey, isLocked: boolean) => {
    if (isLocked) {
      onLockedRangeSelect?.(key);
      return;
    }
    onChange({ ...value, range: key });
  };

  const topicOptions = useMemo(() => [{ id: '', name: 'All topics' }, ...topics], [topics]);

  return (
    <div className="rounded-2xl border border-[#2a2a2a] bg-neutral-900/40 p-4 md:p-5 flex flex-col gap-4">
      {/* Row 1: Date ranges + toggles */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="flex flex-wrap items-center gap-2 md:col-span-7">
          {ranges.map(r => {
            const active = value.range === r.key;
            const locked = lockedRanges.includes(r.key);
            return (
              <CustomButton
                key={r.key}
                type="button"
                onClick={() => handleRangeClick(r.key, locked && !active)}
                aria-pressed={active}
                aria-disabled={locked && !active}
                sx={{
                  height: 36,
                  minWidth: 0,
                  px: 1.5,
                  bgcolor: active ? 'rgba(206,171,177,0.18)' : 'transparent',
                  borderColor: '#CEABB1',
                  color: '#CEABB1',
                  opacity: locked && !active ? 0.45 : 1,
                  cursor: locked && !active ? 'not-allowed' : undefined,
                }}
              >
                {r.label}
              </CustomButton>
            );
          })}
        </div>
        <div className="md:col-span-5 flex items-center md:justify-end gap-4">
          <span className="text-sm text-neutral-300">Only Pomodoro</span>
          <CustomToggle
            checked={value.onlyPomodoro}
            onChange={(e: any) => onChange({ ...value, onlyPomodoro: Boolean(e.target?.checked) })}
            aria-label="Only Pomodoro"
          />
          <span className="text-sm text-neutral-300">Interrupted</span>
          <CustomToggle
            checked={value.onlyInterrupted}
            onChange={(e: any) => onChange({ ...value, onlyInterrupted: Boolean(e.target?.checked) })}
            aria-label="Only Interrupted"
          />
        </div>
      </div>

      {/* Row 2: Topic + Search */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <div className="md:col-span-5">
          <CustomDropdown
            label="Topic"
            value={value.topicId || ''}
            onChange={(e: any) => onChange({ ...value, topicId: e.target.value || null })}
            options={topicOptions.map(t => ({ value: t.id, label: t.name }))}
          />
        </div>
        <div className="md:col-span-7">
          <CustomTextField
            label="Search notes/tags"
            value={localQ}
            onChange={(e: any) => setLocalQ(e.target.value)}
            onKeyDown={(e: any) => { if (e.key === 'Enter') onChange({ ...value, q: localQ }); }}
            aria-label="Search notes or tags"
          />
        </div>
      </div>
    </div>
  );
}
