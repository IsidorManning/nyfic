"use client";
import React from "react";
import { TextField, useMediaQuery } from "@mui/material";
import { useTheme } from "@mui/material/styles";

const CONTROL_HEIGHT = { xs: 40, sm: 44 };        // keep in sync with Select
// inside CustomTextField sx (replace the input sizing parts)

const CustomTextField = ({ sx = {}, autoCompact = true, ...props }) => {
  const theme = useTheme();
  const isXs = useMediaQuery(theme.breakpoints.down("sm"));
  const h = isXs && autoCompact ? CONTROL_HEIGHT.xs : CONTROL_HEIGHT.sm;

  return (
    <TextField
      {...props}
      fullWidth
      variant="outlined"
      label={props.label ?? "New Password"}
      InputLabelProps={{
        sx: {
          color: "grey",
          top: "-10%",
          transformOrigin: "left top",
          pointerEvents: "none",

          "&.Mui-focused": { color: "#CEABB1" },
          "&.MuiFormLabel-filled": { color: "white" },

          // float when focused/filled (match MUI’s default spot)
          "&.MuiInputLabel-shrink": {
            top: 0,
            transform: "translate(14px, -9px) scale(0.75)",
          },
        },
      }}
      sx={{
        "& .MuiOutlinedInput-root": {
          height: h,
          backgroundColor: "black",
          transition: "background-color 120ms ease, border-color 120ms ease",

          // use padding (not fixed height) so label math works
          "& .MuiOutlinedInput-input": {
            padding: { xs: "10px 12px", sm: "12px 12px" },
            boxSizing: "border-box",
            color: "white",
            fontSize: { xs: 12, sm: 14, md: 16 },
            lineHeight: 1.25,
          },

          "& fieldset": { borderColor: "#2a2a2a" },
          "&:hover fieldset": { borderColor: "#4a4a4a" },
          "&.Mui-focused fieldset": { borderColor: "#CEABB1" },

          "&:hover": { backgroundColor: "rgba(206,171,177,0.06)" },
          "&.Mui-focused": { backgroundColor: "rgba(206,171,177,0.12)" },

          "& .MuiInputBase-input": { color: "white" },
        },

        // don’t clip the notch
        "& .MuiInputLabel-shrink": { backgroundColor: "transparent" },
        ...sx,
      }}
    />


  );
};

export default CustomTextField;
