"use client";

import { useMemo } from "react";
import { Autocomplete, Chip, type AutocompleteProps, TextField } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { mergeSx } from "./utils";

export interface CustomMultiSelectProps {
  label?: string;
  placeholder?: string;
  helperText?: string;
  limit?: number;
  options?: string[];
  value?: string[];
  onChange?: (value: string[]) => void;
  sx?: SxProps<Theme>;
}

const inputLabelSx = {
  color: "grey",
  "&.Mui-focused": { color: "#CEABB1" },
  "&.MuiFormLabel-filled": { color: "white" },
};

const inputRootSx = {
  "& .MuiInputBase-root": {
    bgcolor: "black",
    borderRadius: 2,
    minHeight: 48,
    px: 1,
    py: 0.5,
    flexWrap: "wrap",
    gap: 0.5,
    "& fieldset": { borderColor: "#2a2a2a" },
    "&:hover fieldset": { borderColor: "#4a4a4a" },
    "&.Mui-focused fieldset": { borderColor: "#CEABB1" },
  },
  "& .MuiInputBase-input": {
    color: "white",
    fontSize: { xs: 12, sm: 14, md: 16 },
    px: 1,
    pb: 0.5,
  },
  "& .MuiChip-root": {
    bgcolor: "rgba(255,255,255,0.08)",
    borderRadius: 999,
    color: "white",
    fontSize: 12,
    "& .MuiChip-deleteIcon": {
      color: "rgba(255,255,255,0.6)",
    },
  },
};

const menuPaperStyles = {
  bgcolor: "rgba(0,0,0,0.92)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 2,
  color: "white",
  boxShadow: "0 18px 32px rgba(0,0,0,0.35)",
};

const CustomMultiSelect = ({
  label,
  placeholder = "Add a value",
  helperText,
  options = [],
  value = [],
  limit = 3,
  onChange,
  sx,
}: CustomMultiSelectProps) => {
  const normalizedOptions = useMemo(() => {
    const merged = new Set<string>(options);
    value.forEach((tag) => merged.add(tag));
    return Array.from(merged);
  }, [options, value]);

  const handleChange: AutocompleteProps<string, true, false, true>["onChange"] = (
    _,
    newValue,
  ) => {
    const nextValues = newValue
      .map((entry) => (typeof entry === "string" ? entry.trim() : entry))
      .filter((entry): entry is string => Boolean(entry));
    const uniqueValues = Array.from(new Set(nextValues));
    const limited = typeof limit === "number" ? uniqueValues.slice(0, limit) : uniqueValues;
    if (onChange) onChange(limited);
  };

  return (
    <Autocomplete
      multiple
      freeSolo
      filterSelectedOptions
      disableCloseOnSelect
      value={value}
      options={normalizedOptions}
      onChange={handleChange}
      sx={mergeSx({ width: "100%" }, sx)}
      slotProps={{
        popper: { modifiers: [{ name: "offset", options: { offset: [0, 8] } }] },
        paper: { sx: menuPaperStyles },
        listbox: {
          sx: {
            maxHeight: 240,
            "& .MuiAutocomplete-option": {
              px: 1.5,
              py: 1,
              borderRadius: 1.5,
              "&[aria-selected='true']": {
                bgcolor: "rgba(206,171,177,0.18)",
              },
              "&.Mui-focused": {
                bgcolor: "rgba(206,171,177,0.12)",
              },
            },
          },
        },
      }}
      renderTags={(selected, getTagProps) =>
        selected.map((option, index) => (
          <Chip
            {...getTagProps({ index })}
            key={option}
            label={option}
            size="small"
            sx={{
              bgcolor: "rgba(255,255,255,0.08)",
              borderRadius: 999,
              color: "white",
              fontSize: 12,
            }}
          />
        ))
      }
      renderInput={(params) => {
        const { InputLabelProps: _ignored, size, ...restParams } = params;

        return (
          <TextField
            {...restParams}
            size={size ?? "medium"} // avoid `"small" | undefined` issue
            label={label}
            placeholder={value.length === 0 ? placeholder : ""}
            helperText={helperText}
            sx={inputRootSx}
            slotProps={{
              inputLabel: {
                sx: inputLabelSx,
              },
            }}
          />
        );
      }}
    />
  );
};

export default CustomMultiSelect;