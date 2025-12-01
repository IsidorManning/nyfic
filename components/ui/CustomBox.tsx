"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import Box, { type BoxProps } from "@mui/material/Box";
import { type Theme } from "@mui/material/styles";

import { mergeSx } from "./utils";

export interface CustomBoxProps extends BoxProps {
  elevated?: boolean;
  bordered?: boolean;
  type?: ButtonHTMLAttributes<HTMLButtonElement>["type"];
  disabled?: boolean;
}

const CustomBox = forwardRef<HTMLDivElement, CustomBoxProps>(
  ({ elevated = false, bordered = false, sx, ...props }, ref) => (
    <Box
      ref={ref}
      {...props}
      sx={mergeSx(
        (theme: Theme) => ({
          borderRadius: (theme.shape.borderRadius as number) * 0.15,
          backgroundColor: theme.palette.background.default,
          border: bordered ? `1px solid ${theme.palette.divider}` : "none",
          boxShadow: elevated ? theme.shadows[8] : "none",
          backdropFilter: elevated ? "blur(4px)" : undefined,
        }),
        sx,
      )}
    />
  ),
);

CustomBox.displayName = "CustomBox";

export default CustomBox;
