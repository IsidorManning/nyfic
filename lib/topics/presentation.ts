"use client";

const ACCENT_PRESETS = {
  pink: "#F2BDC6",
  blue: "#93C5FD",
  mint: "#6EE7B7",
  yellow: "#FCD34D",
  violet: "#C4B5FD",
  amber: "#FBBF24",
} as const;

export const DEFAULT_TOPIC_ACCENT = ACCENT_PRESETS.pink;

export const resolveTopicAccentColor = (value: unknown, fallback = DEFAULT_TOPIC_ACCENT) => {
  if (!value || typeof value !== "string") return fallback;
  const normalized = value.trim();
  if (!normalized) return fallback;
  return ACCENT_PRESETS[normalized as keyof typeof ACCENT_PRESETS] ?? normalized;
};

export const topicAccentToRgba = (color: unknown, alpha: number) => {
  if (typeof color !== "string") return null;

  // normalize: strip leading '#' if present
  const raw = color.trim().replace(/^#/, "");

  // must be exactly 6 hex characters
  if (!/^[0-9a-fA-F]{6}$/.test(raw)) return null;

  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);

  const a = Math.min(Math.max(alpha, 0), 1);

  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

export const extractTopicEmoji = (source: { emoji?: unknown } | null | undefined) => {
  if (!source) return "";
  const raw = source.emoji;
  return typeof raw === "string" ? raw.trim() : "";
};
