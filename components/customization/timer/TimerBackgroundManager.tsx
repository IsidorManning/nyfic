"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { Box, Typography } from "@mui/material";
import { IconTrash, IconCheck } from "@tabler/icons-react";
import { CustomButton, CustomColorPicker } from "@/components/ui";
import CustomSlider from "@/components/ui/CustomSlider";
import CustomStack from "@/components/ui/CustomStack";
import { useAuth } from "@/lib/AuthContext";
import { useTimerPreferences } from "@/lib/timer/context/hooks/useTimerPreferences";
import {
  fetchTimerBackgrounds,
  fetchDefaultTimerBackgrounds,
  uploadTimerBackgroundFile,
  insertTimerBackground,
  resetTimerCustomizationSettings,
} from "@/lib/utils/timerCustomizationUtils";
import { canAddTimerBackground } from "@/lib/utils/quota/storageQuota";
import { getUserPlan } from "@/lib/utils/subscriptionUtils";
import { TIMER_BACKGROUND_LIMITS } from "@/lib/utils/constants";
import CustomTypography from "@/components/ui/CustomTypography";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Box>
    <CustomTypography variant="subtitle2" sx={{ fontWeight: 600, mb: 1 }}>
      {title}
    </CustomTypography>
    {children}
  </Box>
);

type BackgroundCardProps = {
  item: any;
  isActive: boolean;
  onSelect: () => void;
  onDelete?: (() => void) | undefined;
  canDelete?: boolean;
};

const BackgroundCard = ({
  item,
  isActive,
  onSelect,
  onDelete,
  canDelete,
}: BackgroundCardProps) => (
  <button
    type="button"
    onClick={onSelect}
    className={`group relative overflow-hidden rounded-xl border transition ${isActive ? "border-[#CEABB1]" : "border-white/10 hover:border-white/30"
      }`}
  >
    {item.type === "video" ? (
      <video src={item.src} className="h-24 w-full object-cover" muted loop />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={item.src} alt="background" className="h-24 w-full object-cover" />
    )}
    {isActive ? (
      <span className="absolute left-2 top-2 inline-flex items-center rounded-full bg-black/60 px-2 py-0.5 text-xs font-semibold text-green-300">
        <IconCheck size={14} className="mr-1" /> Active
      </span>
    ) : null}
    {canDelete ? (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete?.();
        }}
        className="absolute right-2 top-2 rounded-full bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100"
        aria-label="Delete background"
      >
        <IconTrash size={16} />
      </button>
    ) : null}
  </button>
);

type TimerBackgroundManagerProps = {
  blur: number;
  overlayColor: string;
  overlayOpacity: number;
  onBlurChange: (value: number) => void;
  onOverlayColorChange: (value: string) => void;
  onOverlayOpacityChange: (value: number) => void;
};

const clampPercentage = (value: number) => Math.min(Math.max(value, 0), 1);

const TimerBackgroundManager = ({
  blur,
  overlayColor,
  overlayOpacity,
  onBlurChange,
  onOverlayColorChange,
  onOverlayOpacityChange,
}: TimerBackgroundManagerProps) => {
  const { user } = useAuth();
  const {
    timerBackground,
    setTimerBackground,
    setTimerBgColor,
    setTimerBgOpacity,
  } = useTimerPreferences();
  const [backgrounds, setBackgrounds] = useState<any[]>([]);
  const [defaultBackgrounds, setDefaultBackgrounds] = useState<any[]>([]);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [backgroundLimit, setBackgroundLimit] = useState(Infinity);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      const plan = await getUserPlan(user.id);
      setBackgroundLimit(TIMER_BACKGROUND_LIMITS[plan] ?? TIMER_BACKGROUND_LIMITS.free);
      const [{ data }, { data: defaults }] = await Promise.all([
        fetchTimerBackgrounds(user.id),
        fetchDefaultTimerBackgrounds(),
      ]);
      setBackgrounds(data ?? []);
      setDefaultBackgrounds(defaults ?? []);
    };
    void load();
  }, [user]);

  const refreshBackgrounds = useCallback(async () => {
    if (!user) return;
    const { data } = await fetchTimerBackgrounds(user.id);
    setBackgrounds(data ?? []);
  }, [user]);

  const onDrop = useCallback(
    async (accepted: File[]) => {
      if (!user || accepted.length === 0) return;

      const file = accepted[0];
      if (!file) return;

      const allowed = await canAddTimerBackground(user.id);
      if (!allowed) {
        setStatusMessage("Background limit reached. Upgrade for more uploads.");
        return;
      }

      const { path, type, error } = await uploadTimerBackgroundFile(user.id, file);
      if (error) {
        setStatusMessage("Upload failed. Please try again.");
        return;
      }
      await insertTimerBackground({
        user_id: user.id,
        type,
        src: path,
        path,
      });
      setStatusMessage(`Uploaded ${file.name}`);
      await refreshBackgrounds();
    },
    [user, refreshBackgrounds],
  );

  const handleDelete = useCallback(
    async (item: any) => {
      await resetTimerCustomizationSettings(item.id);
      if (timerBackground?.path === item.path) {
        setTimerBackground(null, true);
      }
      await refreshBackgrounds();
    },
    [timerBackground, refreshBackgrounds, setTimerBackground],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif"],
      "video/*": [".mp4", ".webm", ".ogg"],
    },
  });

  const normalizedOverlayOpacity = Number.isFinite(overlayOpacity)
    ? clampPercentage(overlayOpacity)
    : 1;

  useEffect(() => {
    if (normalizedOverlayOpacity !== 1) {
      onOverlayOpacityChange(1);
      setTimerBgOpacity(1, true);
    }
  }, [normalizedOverlayOpacity, onOverlayOpacityChange, setTimerBgOpacity]);
  const uploadedCount = backgrounds.length;
  const limitReached = uploadedCount >= backgroundLimit;

  const renderGallery = useCallback(
    (items: any[], allowDelete = false) => {
      if (!items.length) return <Typography color="text.secondary">No backgrounds yet.</Typography>;
      return (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <BackgroundCard
              key={item.id ?? item.path}
              item={item}
              isActive={timerBackground?.path === item.path}
              onSelect={() => setTimerBackground(item, true)}
              onDelete={allowDelete ? () => { void handleDelete(item) } : undefined}
              canDelete={allowDelete}
            />
          ))}
        </div>
      );
    },
    [handleDelete, setTimerBackground, timerBackground],
  );

  return (
    <CustomStack spacing={2}>
      <Section title="Upload new background">
        <div
          {...getRootProps()}
          className={`rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${isDragActive ? "border-[#CEABB1] bg-[#CEABB1]/5" : "border-white/20 hover:border-white/40"
            } ${limitReached ? "opacity-50 pointer-events-none" : ""}`}
        >
          <input {...getInputProps()} />
          <Typography sx={{ color: "white", fontWeight: 500 }}>
            {limitReached ? "Upload limit reached" : "Drag & drop or click to upload"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            PNG, JPG, GIF, MP4 (max {backgroundLimit} uploads)
          </Typography>
        </div>
        {statusMessage ? (
          <Typography variant="caption" color="text.secondary">
            {statusMessage}
          </Typography>
        ) : null}
      </Section>

      <Section title="Your backgrounds">{renderGallery(backgrounds, true)}</Section>
      <Section title="Nyfic presets">{renderGallery(defaultBackgrounds, false)}</Section>

      <Section title="Tint overlay">
        <CustomColorPicker
          value={overlayColor || "#0A0A0A"}
          onChange={(e) => {
            const next = e.target.value;
            onOverlayColorChange(next);
            setTimerBgColor(next, true);
            onOverlayOpacityChange(1);
            setTimerBgOpacity(1, true);
          }}
          text="Overlay color"
        />
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          Overlay opacity locked at 100% for a consistent backdrop.
        </Typography>
      </Section>

      <Section title="Blur">
        <Typography variant="body2" color="text.secondary">
          Blur strength: {blur}px
        </Typography>
        <CustomSlider
          min={0}
          max={60}
          value={blur}
          onChange={(_, next) => onBlurChange(Array.isArray(next) ? Number(next[0]) : Number(next))}
        />
      </Section>

      <CustomButton
        variant="outlined"
        onClick={() => {
          setTimerBackground(null, true);
        }}
      >
        Remove background
      </CustomButton>
    </CustomStack>
  );
};

export default TimerBackgroundManager;
