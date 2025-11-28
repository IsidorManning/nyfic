"use client";

import { ReactNode } from "react";
import { Backdrop, type BackdropProps } from "@mui/material";

export interface CustomBackdropProps extends BackdropProps {
  blur?: number;
  children?: ReactNode;
}

const CustomBackdrop = ({
  blur = 8,
  sx,
  children,
  ...props
}: CustomBackdropProps) => (
  <Backdrop
    sx={{
      color: "#CEABB1",
      zIndex: (theme) => theme.zIndex.modal + 1,
      bgcolor: "rgba(10, 10, 10, 0.75)",
      backdropFilter: `blur(${blur}px)`,
      ...sx,
    }}
    {...props}
  >
    {children}
  </Backdrop>
);

export default CustomBackdrop;
