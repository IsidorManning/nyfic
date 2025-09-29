"use client";
import React, { useMemo, useState } from "react";
import { LocalizationProvider, DateTimePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { useTheme } from "@mui/material/styles";
import { useMediaQuery } from "@mui/material";

const PINK = "#CEABB1";
const BG_HOVER = "rgba(206,171,177,0.06)";

const HEIGHT_XS = 40;
const HEIGHT_SM = 44;

const CustomDateTimeField = ({
  label,
  value,
  onChange,
  autoCompact = true,
  sx = {},
  ...props
}) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down("sm"));
  const H = useMemo(() => (autoCompact && isXs ? HEIGHT_XS : HEIGHT_SM), [autoCompact, isXs]);

  const [internal, setInternal] = useState(() => {
    if (value && dayjs(value).isValid()) return dayjs(value);
    return null;
  });

  const handleChange = (newVal) => {
    setInternal(newVal);
    onChange?.(newVal);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DateTimePicker
        label={label}
        value={value ? dayjs(value) : internal}
        onChange={handleChange}
        sx={{
          "& fieldset": { borderColor: "#2a2a2a" },
          "&:hover fieldset": { borderColor: "#4a4a4a" },
          "&.Mui-focused fieldset": { borderColor: PINK },
          borderRadius: '4px',
          bgcolor: 'black',
          '& .MuiSvgIcon-root': { color: PINK },
          ...sx,
        }}
        slotProps={{
          popper: {
            sx: {
              "& .MuiPaper-root": {
                bgcolor: "#111",
                color: "white",
                border: "1px solid #1e1e1e",
                borderRadius: 12,
                boxShadow: 6,
                overflow: "hidden",
              },
              "& .MuiPickersDay-root": {
                borderRadius: 10,
                "&:hover": { backgroundColor: BG_HOVER },
                "&.Mui-selected": {
                  backgroundColor: "rgba(206,171,177,0.22)",
                  color: "white",
                  "&:hover": { backgroundColor: "rgba(206,171,177,0.28)" },
                },
                "&.MuiPickersDay-today": { outline: `1px solid ${PINK}` },
              },
              "& .MuiPickersYear-yearButton, & .MuiPickersMonth-monthButton": {
                color: "white",
                borderRadius: 10,
                "&:hover": { backgroundColor: BG_HOVER },
                "&.Mui-selected": {
                  backgroundColor: "rgba(206,171,177,0.22)",
                  "&:hover": { backgroundColor: "rgba(206,171,177,0.28)" },
                },
              },
              "& .MuiDialogActions-root .MuiButton-root, & .MuiPickersActionBar-root .MuiButton-root": {
                color: "white",
                textTransform: "none",
              },
              "& .MuiPickersCalendarHeader-switchViewButton, & .MuiPickersArrowSwitcher-button": {
                color: "white",
                "&:hover": { color: PINK, backgroundColor: "transparent" },
              },
            },
          },
          dialog: {
            sx: {
              "& .MuiPaper-root": {
                bgcolor: "#111",
                color: "white",
                border: "1px solid #1e1e1e",
                borderRadius: 12,
              },
            },
          },
          textField: { size: isXs ? 'small' : 'medium' },
        }}
        {...props}
      />
    </LocalizationProvider>
  );
};

export default CustomDateTimeField;

