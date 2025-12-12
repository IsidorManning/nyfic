"use client";

import React from "react";
import clsx from "clsx";
import { IconVolume, IconVolumeOff } from "@tabler/icons-react";
import CustomSlider from "@/components/ui/CustomSlider";

export type CustomSoundSliderProps = {
  value: number;
  muted?: boolean;
  onChange: (value: number) => void;
  onMuteToggle?: () => void;
  label?: string;
  className?: string;
  compact?: boolean;
};

const CustomSoundSlider: React.FC<CustomSoundSliderProps> = ({
  value,
  muted = false,
  onChange,
  onMuteToggle,
  label,
  className,
  compact = false,
}) => {
  const displayValue = Math.round(Math.min(Math.max(value, 0), 1) * 100);

  return (
    <div className={clsx("flex w-full flex-col gap-2", compact && "gap-1", className)}>
      <div className="flex items-center justify-between text-xs uppercase tracking-wide text-white/70">
        <span>{label ?? "Volume"}</span>
        <span className="font-semibold text-white/80">{muted ? "Muted" : `${displayValue}%`}</span>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMuteToggle}
          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-transparent text-white transition hover:border-white/40 hover:bg-white/10"
          aria-label={muted ? "Unmute" : "Mute"}
        >
          {muted ? <IconVolumeOff size={18} /> : <IconVolume size={18} />}
        </button>
        <CustomSlider
          value={displayValue}
          min={0}
          max={100}
          step={1}
          onChange={(_, next) => {
            const numeric = Array.isArray(next) ? next[0] : next;
            if (typeof numeric === "number" && Number.isFinite(numeric)) {
              onChange(Math.min(Math.max(numeric, 0), 100) / 100);
            }
          }}
          sx={{ flexGrow: 1 }}
        />
      </div>
    </div>
  );
};

export default CustomSoundSlider;
