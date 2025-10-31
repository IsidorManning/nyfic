"use client";
import React from "react";
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  useMediaQuery,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import { IconCheck } from "@tabler/icons-react";

/**
 * @typedef {{ value?: string | number; label?: string }} CustomDropdownOption
 */

/**
 * @typedef {object} CustomDropdownProps
 * @property {string} [label]
 * @property {(CustomDropdownOption | string | number)[]} [options]
 * @property {string | number} [value]
 * @property {(event: any) => void} [onChange]
 * @property {Record<string, unknown>} [sx]
 * @property {boolean} [autoCompact]
 */

/**
 * @param {CustomDropdownProps} props
 */
const CustomDropdown = ({
  label,
  options = [],
  value,
  onChange,
  sx = {},
  autoCompact = true,
  ...props
}) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down("sm"));
  const compact = autoCompact && isXs;

  return (
    <FormControl fullWidth sx={sx} size={compact ? "small" : "medium"}>
      {label && (
        <InputLabel
          sx={{
            color: "white",
            fontSize: { xs: 12, sm: 13, md: 14 },
            "&.Mui-focused": { color: "#CEABB1" },
            "&.MuiFormLabel-filled": { color: "white" },
          }}
        >
          {label}
        </InputLabel>
      )}

      <Select
        value={value}
        onChange={onChange}
        label={label}
        {...props}
        sx={{
          color: "white",
          bgcolor: "black",
          maxWidth: "100%",
          fontSize: { xs: 12, sm: 14, md: 16 },
          "& .MuiSelect-select": {
            py: { xs: 0.75, sm: 1, md: 1.25 },
            px: { xs: 1, sm: 1.25, md: 1.5 },
          },
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "#2a2a2a" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#4a4a4a" },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: "#CEABB1",
          },
          "& .MuiSvgIcon-root": {
            color: "white",
            fontSize: { xs: 18, sm: 22, md: 24 },
          },
        }}
        MenuProps={{
          disableScrollLock: true,
          anchorOrigin: { vertical: "bottom", horizontal: "left" },
          transformOrigin: { vertical: "top", horizontal: "left" },
          PaperProps: {
            sx: {
              bgcolor: "black",
              color: "white",
              border: "1px solid #1e1e1e",
              boxShadow: 6,
              borderRadius: 2,
              // inner padding so we can show gutters
              p: 0.5,
              width: { xs: "100%", sm: "auto" },
              maxHeight: { xs: 240, sm: 320 },
            },
          },
          MenuListProps: {
            dense: compact,
            sx: {
              // vertical gutters (space between items) instead of borders
              display: "flex",
              flexDirection: "column",
              gap: 0.5, // 4px
              p: 0,     // already padded via PaperProps
            },
          },
        }}
        renderValue={(selected) => {
          const current =
            options.find((o) => (o?.value ?? o) === selected) ?? selected;
          return typeof current === "object" ? current.label : String(current);
        }}
      >
        {options.map((opt) => {
          const val = (opt && opt.value) ?? opt;
          const labelText = (opt && opt.label) ?? String(opt);
          const selected = value === val;

          return (
            <MenuItem
              key={String(val)}
              value={val}
              sx={{
                // "card-like" chip; no borders, uses elevation + subtle bg
                borderRadius: 1.5,
                bgcolor: "rgba(255,255,255,0.035)",
                minHeight: compact ? 36 : 44,
                py: compact ? 0.5 : 0.75,
                px: 1,
                fontSize: { xs: 12, sm: 14, md: 14 },
                lineHeight: 1.25,
                display: "flex",
                alignItems: "center",
                gap: 1,
                // very soft inset hairline to keep shape crisp on OLED blacks
                boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.04)",
                transition: "background-color 120ms ease, transform 80ms ease",
                "&:hover": {
                  bgcolor: "rgba(206,171,177,0.10)",
                },
                "&.Mui-selected": {
                  bgcolor: "rgba(206,171,177,0.18)",
                  "&:hover": { bgcolor: "rgba(206,171,177,0.22)" },
                },
                // tiny press feedback (optional)
                "&:active": { transform: "translateY(1px)" },
              }}
            >
              {selected && (
                <IconCheck fontSize="small" sx={{ opacity: 0.9 }} />
              )}
              {labelText}
            </MenuItem>
          );
        })}
      </Select>
    </FormControl>
  );
};

export default CustomDropdown;
