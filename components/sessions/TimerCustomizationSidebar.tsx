"use client";

import React, { useState, useEffect, type ReactNode, type ChangeEvent, type FocusEvent } from "react";
import { useDropzone, type FileWithPath } from "react-dropzone";
import SessionPanelContainer from "@/components/sessions/SessionPanelContainer";
import { useAuth } from "@/lib/AuthContext";
import { useTimerPreferences } from "@/lib/timer/context/hooks/useTimerPreferences";
import {
  fetchTimerBackgrounds,
  fetchDefaultTimerBackgrounds,
  uploadTimerBackgroundFile,
  insertTimerBackground,
  resetTimerCustomizationSettings,
} from "@/lib/utils/timerCustomizationUtils";
import { Typography, FormControlLabel } from "@mui/material";
import { IconCheck, IconTrash } from "@tabler/icons-react";
import {
  CustomButton,
  CustomSlider,
  CustomCheckbox,
  CustomColorPicker,
} from "@/components/ui";
import UpgradeNotice from "@/components/UpgradeNotice";
import { getUserPlan } from "@/lib/utils/subscriptionUtils";
import { canAddTimerBackground } from "@/lib/utils/quota/storageQuota";
import { TIMER_BACKGROUND_LIMITS } from "@/lib/utils/constants";

type TimerBackground = {
  id: string;
  type: "image" | "video" | null;
  src: string;
  path?: string | null;
  created_at?: string | null;
};

type TimerCustomizationSidebarProps = {
  isOpen: boolean;
  onClose: () => void;
  variant?: "sidebar" | "overlay";
};

const TimerCustomizationSidebar: React.FC<TimerCustomizationSidebarProps> = ({
  isOpen,
  onClose,
  variant = "sidebar",
}) => {
  const { user } = useAuth();
  const [backgrounds, setBackgrounds] = useState<TimerBackground[]>([]);
  const [defaultBackgrounds, setDefaultBackgrounds] = useState<TimerBackground[]>([]);
  const [uploadedFile, setUploadedFile] = useState<string | null>(null);
  const [error, setError] = useState<ReactNode | null>(null);
  const [backgroundLimit, setBackgroundLimit] = useState<number>(Infinity);
  const {
    timerBackground,
    setTimerBackground,
    timerFontColor,
    setTimerFontColor,
    timerBgColor,
    setTimerBgColor,
    timerBgOpacity,
    setTimerBgOpacity,
    timerBgRadius,
    setTimerBgRadius,
    timerBgEnabled,
    setTimerBgEnabled,
    resetTimerCustomization,
  } = useTimerPreferences();

  useEffect(() => {
    const loadBackgrounds = async () => {
      if (!user) return;

      const plan = await getUserPlan(user.id);
      setBackgroundLimit(TIMER_BACKGROUND_LIMITS[plan] ?? TIMER_BACKGROUND_LIMITS.free);
      const [{ data }, { data: defaults }] = await Promise.all([
        fetchTimerBackgrounds(user.id),
        fetchDefaultTimerBackgrounds(),
      ]);
      setBackgrounds(data || []);
      setDefaultBackgrounds(defaults || []);
    };
    void loadBackgrounds();
  }, [user, isOpen]);

  const onDrop = async (accepted: FileWithPath[]) => {
    if (!user || accepted.length === 0) return;
    const allowed = await canAddTimerBackground(user.id);
    if (!allowed) {
      setError(
        <UpgradeNotice message="Background limit reached. Please upgrade for more uploads." />,
      );
      return;
    }
    const file = accepted[0];
    if (!file) return;
    const { path, type, error: uploadError } = await uploadTimerBackgroundFile(user.id, file);
    if (uploadError) {
      setError("Failed to upload background");
      return;
    }

    await insertTimerBackground({
      user_id: user.id,
      type,
      src: path,
      path,
    });
    const { data } = await fetchTimerBackgrounds(user.id);
    setBackgrounds(data || []);
    setUploadedFile(file.name);
    setError(null);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif"],
      "video/*": [".mp4", ".webm", ".ogg"],
    },
  });

  const handleDelete = async (event: React.MouseEvent<HTMLButtonElement>, bg: TimerBackground) => {
    if (!user) return;
    event.stopPropagation();
    await resetTimerCustomizationSettings(user.id);
    setBackgrounds((prev) => prev.filter((b) => b.id !== bg.id));
    if (timerBackground?.path === bg.path) {
      setTimerBackground(null, true);
    }
  };

  const renderBackground = (bg: TimerBackground, showDelete = true) => {
    const fileName = bg.path?.split("/").pop();
    const created = bg.created_at ? new Date(bg.created_at).toLocaleDateString() : "";
    return (
      <div
        key={bg.id}
        className="relative cursor-pointer"
        onClick={() => {
          setTimerBackground(bg, true);
        }}
      >
        {bg.type === "video" ? (
          <video src={bg.src} className="w-full h-24 object-cover" muted loop />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={bg.src} alt="background" className="w-full h-24 object-cover" />
        )}
        {showDelete && (
          <button
            type="button"
            onClick={(e) => handleDelete(e, bg)}
            className="absolute top-1 right-1 bg-black/50 rounded-full p-1 text-white hover:bg-black/80"
            aria-label="Delete background"
          >
            <IconTrash size={14} />
          </button>
        )}
        {timerBackground?.path === bg.path && (
          <div className="absolute top-1 left-1 bg-black/50 rounded-full p-1">
            <IconCheck size={14} className="text-green-500" />
          </div>
        )}
        <div className="mt-1 text-white text-xs">
          <p className="truncate">{fileName}</p>
          {created && <p className="opacity-70">{created}</p>}
        </div>
      </div>
    );
  };

  const images = backgrounds.filter((b) => b.type === "image");
  const videos = backgrounds.filter((b) => b.type === "video");
  const defaultImages = defaultBackgrounds.filter((b) => b.type === "image");
  const defaultVideos = defaultBackgrounds.filter((b) => b.type === "video");

  const handleFontColorChange = (event: ChangeEvent<HTMLInputElement>) => {
    setTimerFontColor(event.target.value);
  };

  const handleFontColorBlur = (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setTimerFontColor(event.target.value, true);
  };

  const handleBgColorChange = (event: ChangeEvent<HTMLInputElement>) => {
    setTimerBgColor(event.target.value);
  };

  const handleOpacityChange = (_event: Event, value: number | number[]) => {
    const normalized = Array.isArray(value) ? value[0] : value;
    setTimerBgOpacity(Number(normalized));
  };

  const handleRadiusChange = (_event: Event, value: number | number[]) => {
    const normalized = Array.isArray(value) ? value[0] : value;
    setTimerBgRadius(Number(normalized));
  };

  return (
    <SessionPanelContainer
      isOpen={isOpen}
      onClose={onClose}
      title="Timer Customization"
      variant={variant}
      width="w-full md:w-[520px]"
    >
      <div className="p-2 space-y-4">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-md p-6 text-center cursor-pointer ${isDragActive ? "border-pink" : "border-theme"
            }`}
        >
          <input {...getInputProps()} />
          {isDragActive ? <p>Drop the file here...</p> : <p>Upload image/video/GIF</p>}
        </div>
        {uploadedFile && (
          <div className="flex items-center gap-2 text-green-500">
            <IconCheck size={20} />
            <Typography sx={{ color: "white" }}>{uploadedFile}</Typography>
          </div>
        )}
        {error && <Typography color="error">{error}</Typography>}

        <CustomButton
          onClick={() => {
            resetTimerCustomization();
            onClose();
          }}
          fullWidth
        >
          Use Default Timer
        </CustomButton>

        <div className="space-y-2">
          <Typography sx={{ color: "white", fontWeight: "bold", mt: 4 }}>Timer Style</Typography>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <CustomColorPicker
                value={timerFontColor}
                onChange={handleFontColorChange}
                onBlur={handleFontColorBlur}
                text="Font Color"
                deferPickerChange
              />
            </div>
            <FormControlLabel
              control={
                <CustomCheckbox
                  checked={!timerBgEnabled}
                  onChange={(e) => {
                    const disabled = e.target.checked;
                    setTimerBgEnabled(!disabled, true);
                    if (disabled) setTimerBgColor("");
                  }}
                />
              }
              label={<Typography sx={{ color: "white", fontSize: "0.875rem" }}>Disable Background</Typography>}
            />
            {timerBgEnabled && (
              <>
                <div className="flex items-center gap-2">
                  <CustomColorPicker
                    value={timerBgColor || "#000000"}
                    onChange={handleBgColorChange}
                    text="Background Color"
                    deferPickerChange
                  />
                </div>
                <div>
                  <Typography sx={{ color: "white", fontSize: "0.875rem" }}>Background Opacity</Typography>
                  <CustomSlider
                    value={timerBgOpacity}
                    min={0}
                    max={1}
                    step={0.05}
                    onChange={handleOpacityChange}
                    deferChange
                  />
                </div>
                <div>
                  <Typography sx={{ color: "white", fontSize: "0.875rem" }}>Background Radius</Typography>
                  <CustomSlider
                    value={timerBgRadius}
                    min={0}
                    max={100}
                    onChange={handleRadiusChange}
                    deferChange
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Typography sx={{ color: "white", fontWeight: "bold" }}>Images & GIFs</Typography>
            <Typography sx={{ color: "white", fontSize: "0.875rem" }}>
              {`${backgrounds.length}/${isFinite(backgroundLimit) ? backgroundLimit : "∞"}`}
            </Typography>
          </div>
          {images.length > 0 && <div className="grid grid-cols-2 gap-2">{images.map((bg) => renderBackground(bg))}</div>}
          {videos.length > 0 && (
            <>
              <Typography sx={{ color: "white", fontWeight: "bold", mt: 2 }}>Videos</Typography>
              <div className="grid grid-cols-2 gap-2">{videos.map((bg) => renderBackground(bg))}</div>
            </>
          )}
          {images.length === 0 && videos.length === 0 && (
            <Typography sx={{ color: "white", opacity: 0.7 }}>No backgrounds uploaded.</Typography>
          )}
        </div>
        {(defaultImages.length > 0 || defaultVideos.length > 0) && (
          <div className="space-y-2 mt-4">
            {defaultImages.length > 0 && (
              <>
                <Typography sx={{ color: "white", fontWeight: "bold" }}>Default Images & GIFs</Typography>
                <div className="grid grid-cols-2 gap-2">{defaultImages.map((bg) => renderBackground(bg, false))}</div>
              </>
            )}
            {defaultVideos.length > 0 && (
              <>
                <Typography sx={{ color: "white", fontWeight: "bold", mt: 2 }}>Default Videos</Typography>
                <div className="grid grid-cols-2 gap-2">{defaultVideos.map((bg) => renderBackground(bg, false))}</div>
              </>
            )}
          </div>
        )}
      </div>
    </SessionPanelContainer>
  );
};

export default TimerCustomizationSidebar;
