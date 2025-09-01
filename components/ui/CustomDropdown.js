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
  const isXs = useMediaQuery(theme.breakpoints.down("sm")); // <600px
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
        displayEmpty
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
          "& .MuiOutlinedInput-notchedOutline": { borderColor: "#CEABB1" },
          "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: "#CEABB1" },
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
              border: "1px solid #2a2a2a",
              boxShadow: 4,
              width: { xs: "100%", sm: "auto" },
              maxHeight: { xs: 240, sm: 320 },
              "& .MuiMenuItem-root": {
                minHeight: compact ? 36 : 48,
                py: compact ? 0.5 : 1,
                fontSize: { xs: 12, sm: 14, md: 14 },
                lineHeight: 1.25,
                color: "white",
                border: "1px solid #818181ff",
                borderRadius: 0,
                transition: "background-color 0.2s ease",
                "&:hover": { bgcolor: "rgba(206, 171, 177, 0.1)" },
                "&.Mui-selected": { bgcolor: "rgba(206, 171, 177, 0.2)" },
              },
            },
          },
          MenuListProps: {
            dense: compact,
          },
        }}
      >
        {options.map((opt) => {
          const val = (opt && opt.value) ?? opt;
          const labelText = (opt && opt.label) ?? String(opt);
          return (
            <MenuItem
              key={String(val)}
              value={val}
              sx={{
                border: "1px solid #818181ff",
                borderRadius: 1,
                transition: "margin 0.2s ease-in-out",
              }}
            >
              {labelText}
            </MenuItem>
          );
        })}
      </Select>
    </FormControl>
  );
};

export default CustomDropdown;
