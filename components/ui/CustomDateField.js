
"use client";
import React, { useState, useMemo } from "react";
import { LocalizationProvider, DatePicker } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs from "dayjs";
import { useTheme } from "@mui/material/styles";
import { useMediaQuery } from "@mui/material";

const PINK = "#CEABB1";
const BG_HOVER = "rgba(206,171,177,0.06)";
const BG_FOCUS = "rgba(206,171,177,0.12)";

// keep these in sync with your Select/TextField
const HEIGHT_XS = 40;
const HEIGHT_SM = 44;

const CustomDateField = ({
  label,
  value,
  onChange,
  defaultDate = "",
  defaultYear = "",
  autoCompact = true,
  sx = {},
  ...props
}) => {
  // responsive height like your other controls
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down("sm"));
  const H = useMemo(() => (autoCompact && isXs ? HEIGHT_XS : HEIGHT_SM), [autoCompact, isXs]);

  // safe initial value
  const fallback =
    (defaultDate && dayjs(defaultDate).isValid() && dayjs(defaultDate)) ||
    (defaultYear && dayjs(`${defaultYear}-01-01`).isValid() && dayjs(`${defaultYear}-01-01`)) ||
    null;

  const [internal, setInternal] = useState(() => {
    if (value && dayjs(value).isValid()) return dayjs(value);
    return fallback;
  });

  const handleChange = (newVal) => {
    setInternal(newVal);
    onChange?.(newVal); // dayjs object
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDayjs}>
      <DatePicker
        label={label}
        value={value ? dayjs(value) : internal}
        onChange={handleChange}
        // Make sure the input looks/behaves like your other fields
        sx={{

          "& fieldset": { borderColor: "#2a2a2a" },
          "&:hover fieldset": { borderColor: "#4a4a4a" },
          "&.Mui-focused fieldset": { borderColor: "#CEABB1" },

          borderRadius: '4px',
          bgcolor: 'black',
          '& .MuiSvgIcon-root': {
            color: '#CEABB1', // your custom icon color
          },
          ...sx,
        }}
        slotProps={{
          // Popper (desktop) paper + calendar theming
          popper: {
            sx: {
              "& .MuiPaper-root": {
                bgcolor: "rgb(10,10,10)",
                color: "white",
                border: "1px solid #1e1e1e",
                borderRadius: 12,
                boxShadow: 6,
                overflow: "hidden",
              },
              // header / toolbar
              "& .MuiPickersLayout-toolbar": {
                borderBottom: "1px solid #1e1e1e",
                backgroundColor: "rgba(255,255,255,0.02)",
              },
              // day buttons
              "& .MuiPickersDay-root": {
                borderRadius: 10,
                "&:hover": { backgroundColor: BG_HOVER },
                "&.Mui-selected": {
                  backgroundColor: "rgba(206,171,177,0.22)",
                  color: "white",
                  "&:hover": { backgroundColor: "rgba(206,171,177,0.28)" },
                },
                "&.MuiPickersDay-today": {
                  outline: `1px solid ${PINK}`,
                },
              },
              // month/year buttons (year view)
              "& .MuiPickersYear-yearButton, & .MuiPickersMonth-monthButton": {
                color: "white",
                borderRadius: 10,
                "&:hover": { backgroundColor: BG_HOVER },
                "&.Mui-selected": {
                  backgroundColor: "rgba(206,171,177,0.22)",
                  "&:hover": { backgroundColor: "rgba(206,171,177,0.28)" },
                },
              },
              // action bar buttons
              "& .MuiDialogActions-root .MuiButton-root, & .MuiPickersActionBar-root .MuiButton-root": {
                color: "white",
                textTransform: "none",
              },
              // navigation arrows
              "& .MuiPickersCalendarHeader-switchViewButton, & .MuiPickersArrowSwitcher-button": {
                color: "white",
                "&:hover": { color: PINK, backgroundColor: "transparent" },
              },
            },
          },

          // Dialog (mobile) – style same as popper
          dialog: {
            sx: {
              "& .MuiPaper-root": {
                bgcolor: "rgb(10,10,10)",
                color: "white",
                border: "1px solid #1e1e1e",
                borderRadius: 12,
              },
            },
          },
        }}
        // sensible defaults (tweak as you like)
        openTo="day"
        views={["year", "month", "day"]}
        disableCloseOnSelect={false}
        {...props}
      />
    </LocalizationProvider>
  );
};

export default CustomDateField;
