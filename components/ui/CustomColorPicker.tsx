"use client";

import {
  type ChangeEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Box from "@mui/material/Box";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { HexColorPicker } from "react-colorful";
import { mergeSx } from "./utils";
import type { CSSProperties } from "react";
import type { InputBaseComponentProps } from "@mui/material/InputBase";
import type { SxProps, Theme } from "@mui/material/styles";

export interface CustomColorPickerProps extends Omit<TextFieldProps, "value" | "onChange"> {
  value?: string;
  onChange?: (event: ChangeEvent<HTMLInputElement>) => void;
  text?: ReactNode;
  deferPickerChange?: boolean;
}

const normalizeColor = (next?: string) => {
  if (!next) return "#000000";
  const trimmed = next.trim();
  if (!trimmed) return "#000000";
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
};

const createChangeEvent = (color: string) =>
({
  target: { value: color },
} as ChangeEvent<HTMLInputElement>);

const CustomColorPicker = ({
  text,
  sx,
  value = "",
  onChange,
  onBlur,
  InputProps,
  inputProps,
  fullWidth = true,
  deferPickerChange = false,
  ...restTextFieldProps
}: CustomColorPickerProps) => {
  const [inputValue, setInputValue] = useState(value);
  const pendingPickerValueRef = useRef<string | null>(null);
  const [isPickerActive, setIsPickerActive] = useState(false);

  useEffect(() => {
    setInputValue(value);
  }, [value]);

  const normalizedColor = useMemo(
    () => normalizeColor(deferPickerChange ? inputValue : value),
    [deferPickerChange, inputValue, value],
  );

  const flushPendingPickerValue = useCallback(() => {
    if (!pendingPickerValueRef.current) return;
    const pending = pendingPickerValueRef.current;
    pendingPickerValueRef.current = null;
    onChange?.(createChangeEvent(pending));
  }, [onChange]);

  const handlePickerChange = useCallback(
    (next: string) => {
      setInputValue(next);
      if (deferPickerChange) {
        pendingPickerValueRef.current = next;
        return;
      }
      onChange?.(createChangeEvent(next));
    },
    [deferPickerChange, onChange],
  );

  const handleInputChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      setInputValue(event.target.value);
      onChange?.(event);
    },
    [onChange],
  );

  const textFieldSx = mergeSx(
    {
      width: fullWidth ? "100%" : "auto",
      display: "flex",
      flexDirection: "column",
      gap: 0.75,
    },
    sx,
  );

  const baseInputSx = (InputProps?.sx ?? {}) as SxProps<Theme>;

  const mergedInputProps: TextFieldProps["InputProps"] = {
    ...InputProps,
    sx: {
      ...(baseInputSx as object),
      color: "white",
      bgcolor: (baseInputSx as any)?.backgroundColor ?? "rgba(255,255,255,0.04)",
    },
  };

  const baseStyle = (inputProps?.style ?? {}) as CSSProperties;

  const mergedStyle: CSSProperties = {
    ...baseStyle,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontFamily: "monospace",
  };

  const mergedInputAttributes: InputBaseComponentProps = {
    ...inputProps,
    style: mergedStyle,
  };

  useEffect(() => {
    if (!deferPickerChange) {
      if (pendingPickerValueRef.current) {
        flushPendingPickerValue();
      }
      setIsPickerActive(false);
      return;
    }
  }, [deferPickerChange, flushPendingPickerValue]);

  useEffect(() => {
    if (!deferPickerChange || !isPickerActive) return;
    const handlePointerUp = () => {
      flushPendingPickerValue();
      setIsPickerActive(false);
    };
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [deferPickerChange, flushPendingPickerValue, isPickerActive]);

  useEffect(() => () => flushPendingPickerValue(), [flushPendingPickerValue]);

  return (
    <Box sx={textFieldSx}>
      <Box
        sx={{
          borderRadius: 2,
          border: "1px solid rgba(255,255,255,0.08)",
          bgcolor: "rgba(255,255,255,0.02)",
          p: 1.5,
          boxShadow: "0 22px 40px rgba(0, 0, 0, 0.65)",
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 1.5,
              border: "1px solid rgba(255,255,255,0.4)",
              bgcolor: normalizedColor,
              boxShadow: "0 12px 25px rgba(0, 0, 0, 0.55)",
            }}
          />
          <TextField
            {...restTextFieldProps}
            fullWidth={fullWidth}
            variant={restTextFieldProps.variant ?? "outlined"}
            size={restTextFieldProps.size ?? "small"}
            value={inputValue}
            onChange={handleInputChange}
            onBlur={onBlur}
            placeholder="#000000"
            InputProps={mergedInputProps}
            inputProps={mergedInputAttributes}
          />
        </Box>
        <Box
          sx={{ borderRadius: 1.5, overflow: "hidden" }}
          onPointerDownCapture={() => {
            if (deferPickerChange) {
              setIsPickerActive(true);
            }
          }}
        >
          <HexColorPicker
            color={normalizedColor}
            onChange={handlePickerChange}
            style={{ width: "100%", height: 210 }}
          />
        </Box>
      </Box>
      {text ? (
        <Typography variant="caption" color="text.secondary">
          {text}
        </Typography>
      ) : null}
    </Box>
  );
};

export default CustomColorPicker;
