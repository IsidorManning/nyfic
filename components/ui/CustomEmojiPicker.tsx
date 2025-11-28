"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Box, CircularProgress, IconButton, Popover, Typography } from "@mui/material";
import { IconMoodSmile } from "@tabler/icons-react";

import CustomTextField, { type CustomTextFieldProps } from "./CustomTextField";

const EmojiPicker = dynamic<any>(() => import("@emoji-mart/react"), { ssr: false });

type EmojiData = Record<string, unknown>;

let emojiDataCache: EmojiData | null = null;
let emojiDataPromise: Promise<EmojiData> | null = null;

const loadEmojiData = async (): Promise<EmojiData> => {
  if (emojiDataCache) return emojiDataCache;
  if (!emojiDataPromise) {
    emojiDataPromise = import("@emoji-mart/data").then((mod) => {
      const resolved = (mod as { default?: EmojiData }).default ?? (mod as EmojiData);
      emojiDataCache = resolved;
      return resolved;
    });
  }
  return emojiDataPromise;
};

export interface CustomEmojiPickerProps
  extends Omit<CustomTextFieldProps, "value" | "onChange" | "InputProps"> {
  value?: string;
  onChange?: (emoji: string) => void;
  maxLength?: number;
  label?: string,
  placeholder?: string,
  helperText?: string,
}

const CustomEmojiPicker = ({
  value = "",
  onChange,
  maxLength = 2,
  label = "Emoji",
  placeholder = "Pick an emoji",
  helperText,
  ...textFieldProps
}: CustomEmojiPickerProps) => {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const [emojiData, setEmojiData] = useState<EmojiData | null>(emojiDataCache);
  const [emojiError, setEmojiError] = useState<string | null>(null);

  const handleOpen = useCallback((event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  }, []);

  const handleClose = useCallback(() => {
    setAnchorEl(null);
  }, []);

  const handleSelect = useCallback(
    (emoji: { native?: string } | any) => {
      if (!emoji?.native) return;
      onChange?.(emoji.native);
      handleClose();
    },
    [handleClose, onChange],
  );

  const handleInputChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const next = maxLength > 0 ? event.target.value.slice(0, maxLength) : event.target.value;
      onChange?.(next);
    },
    [maxLength, onChange],
  );

  const emojiValue = useMemo(() => value ?? "", [value]);
  const isPickerOpen = Boolean(anchorEl);

  useEffect(() => {
    if (!isPickerOpen || emojiData) return;
    let active = true;

    loadEmojiData()
      .then((data) => {
        if (!active) return;
        setEmojiData(data);
        setEmojiError(null);
      })
      .catch((err) => {
        console.error("Failed to load emoji data", err);
        if (active) setEmojiError("Unable to load emoji picker");
      });

    return () => {
      active = false;
    };
  }, [isPickerOpen, emojiData]);

  return (
    <>
      <CustomTextField
        label={label}
        value={emojiValue}
        onChange={handleInputChange}
        placeholder={placeholder}
        helperText={helperText}
        InputProps={{
          endAdornment: (
            <IconButton
              aria-label="Open emoji picker"
              size="small"
              onClick={handleOpen}
              sx={{ color: "var(--color-text-secondary)" }}
            >
              <IconMoodSmile size={18} />
            </IconButton>
          ),
        }}
        {...textFieldProps}
      />

      {isPickerOpen ? (
        <Popover
          open
          anchorEl={anchorEl}
          onClose={handleClose}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          PaperProps={{
            sx: {
              mt: 1,
              borderRadius: 3,
              backgroundColor: "var(--surface-panel)",
              border: "1px solid var(--color-border-subtle)",
              boxShadow: "var(--shadow-soft)",
            },
          }}
        >
          <Box sx={{ p: 1.5, minWidth: 280 }}>
            {emojiError ? (
              <Typography variant="body2" color="error">
                {emojiError}
              </Typography>
            ) : emojiData ? (
              <EmojiPicker
                data={emojiData}
                onEmojiSelect={handleSelect}
                theme="dark"
                previewPosition="none"
                searchPosition="sticky"
                skinTonePosition="none"
                perLine={8}
                emojiSize={20}
                dynamicWidth
              />
            ) : (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <CircularProgress size={16} />
                <Typography variant="body2" color="text.secondary">
                  Loading emoji picker…
                </Typography>
              </Box>
            )}
          </Box>
        </Popover>
      ) : null}
    </>
  );
};

export default CustomEmojiPicker;
