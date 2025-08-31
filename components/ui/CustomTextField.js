"use client";
import React from "react";
import { TextField, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";

const CONTROL_HEIGHT = { xs: 40, sm: 44 };        // keep in sync with Select
// inside CustomTextField sx (replace the input sizing parts)
const PY = { xs: 9, sm: 11 };                 // vertical padding
const LABEL_Y = { xs: 13, sm: 14 };           // unfocused label baseline

const CustomTextField = ({ sx = {}, autoCompact = true, ...props }) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down("sm"));
  const h = isXs && autoCompact ? CONTROL_HEIGHT.xs : CONTROL_HEIGHT.sm;

  return (
    <TextField
      {...props}
      fullWidth
      variant="outlined"
      InputLabelProps={{
        sx: {
          color: "white",
          "&.Mui-focused": { color: "#CEABB1" },
          "&.MuiFormLabel-filled": { color: "white" },
        },
      }}
      sx={{
        // OUTER WRAPPER
        "& .MuiOutlinedInput-root": {
          backgroundColor: "black",
          transition: "background-color 120ms ease, border-color 120ms ease",

          // equalized height via input padding
          "& .MuiOutlinedInput-input": {
            height: h,               // fixes overall control height
            boxSizing: "border-box",
            padding: "0 12px",       // vertical center handled by height
            display: "flex",
            alignItems: "center",
            color: "white",
            fontSize: { xs: 12, sm: 14, md: 16 },
            lineHeight: 1.25,
          },

          '& .MuiOutlinedInput-root': {
            '& fieldset': { borderColor: '#CEABB1' },
            '&:hover fieldset': { borderColor: '#CEABB1' },
            '&.Mui-focused fieldset': { borderColor: '#CEABB1' },
            bgcolor: 'black',
          },
          '& .MuiInputLabel-root': {
            color: 'white',
            '&.Mui-focused': { color: '#CEABB1' },
          },
          '& .MuiInputBase-input': { color: 'white' },

          // border colors
          "& fieldset": { borderColor: "#2a2a2a" },
          "&:hover fieldset": { borderColor: "#4a4a4a" },
          "&.Mui-focused fieldset": { borderColor: "#CEABB1" },

          // background tints
          "&:hover": {
            backgroundColor: "rgba(206,171,177,0.06)",
          },
          "&.Mui-focused": {
            backgroundColor: "rgba(206,171,177,0.12)",
          },
        },

        // ensure label doesn't clip the notch
        "& .MuiInputLabel-shrink": { backgroundColor: "transparent" },

        ...sx,
      }}
    />
  );
};

export default CustomTextField;
