"use client";

import { type ChangeEvent, useMemo } from "react";
import { Box, IconButton } from "@mui/material";
import { IconMinus, IconPlus } from "@tabler/icons-react";

import CustomTextField, { type CustomTextFieldProps } from "./CustomTextField";

export interface CustomNumberFieldProps
  extends Omit<CustomTextFieldProps, "type" | "value" | "onChange"> {
  value?: number | "";
  onChange?: (value: number | "") => void;
  min?: number;
  max?: number;
  step?: number;
  disableNativeStep?: boolean;
}

const clampValue = (value: number, min?: number, max?: number) => {
  let next = value;
  if (typeof min === "number") {
    next = Math.max(min, next);
  }
  if (typeof max === "number") {
    next = Math.min(max, next);
  }
  return next;
};

const CustomNumberField = ({
  value = "",
  onChange,
  min,
  max,
  step = 1,
  disableNativeStep = false,
  InputProps,
  ...props
}: CustomNumberFieldProps) => {
  const numericValue = typeof value === "number" ? value : undefined;
  const disableDecrease = useMemo(
    () => typeof min === "number" && typeof numericValue === "number" && numericValue <= min,
    [min, numericValue],
  );
  const disableIncrease = useMemo(
    () => typeof max === "number" && typeof numericValue === "number" && numericValue >= max,
    [max, numericValue],
  );

  const emitChange = (next: number | "") => {
    if (onChange) onChange(next);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value;
    if (raw === "") {
      emitChange("");
      return;
    }
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    emitChange(clampValue(parsed, min, max));
  };

  const handleStep = (modifier: number) => {
    const base = typeof numericValue === "number" ? numericValue : 0;
    const next = clampValue(base + modifier * step, min, max);
    emitChange(Number.isNaN(next) ? base : Math.round(next * 1000) / 1000);
  };

  const buttonAdornment = (
    <Box sx={{ display: "flex", flexDirection: "row", gap: 0.5, ml: 1 }}>
      <IconButton
        size="small"
        aria-label="Decrease value"
        onClick={() => handleStep(-1)}
        disabled={disableDecrease}
        sx={{
          p: 0.5,
          bgcolor: "rgba(255,255,255,0.06)",
          borderRadius: 1,
          color: "white",
          "&:hover": { bgcolor: "rgba(206,171,177,0.22)" },
          "&.Mui-disabled": { color: "rgba(255,255,255,0.3)" },
        }}
      >
        <IconMinus size={16} stroke={1.75} />
      </IconButton>
      <IconButton
        size="small"
        aria-label="Increase value"
        onClick={() => handleStep(1)}
        disabled={disableIncrease}
        sx={{
          p: 0.5,
          bgcolor: "rgba(255,255,255,0.06)",
          borderRadius: 1,
          color: "white",
          "&:hover": { bgcolor: "rgba(206,171,177,0.22)" },
          "&.Mui-disabled": { color: "rgba(255,255,255,0.3)" },
        }}
      >
        <IconPlus size={16} stroke={1.75} />
      </IconButton>
    </Box>
  );

  const mergedEndAdornment = InputProps?.endAdornment ? (
    <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
      {InputProps.endAdornment}
      {buttonAdornment}
    </Box>
  ) : (
    buttonAdornment
  );

  return (
    <CustomTextField
      {...props}
      type="number"
      value={value}
      onChange={handleInputChange}
      InputProps={{
        inputMode: "numeric",
        inputProps: {
          min,
          max,
          step: disableNativeStep ? "any" : step,
        },
        endAdornment: mergedEndAdornment,
        ...InputProps,
      }}
    />
  );
};

export default CustomNumberField;
