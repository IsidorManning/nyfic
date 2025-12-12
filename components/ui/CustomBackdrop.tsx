"use client";

import { ReactNode, useMemo } from "react";
import { createPortal } from "react-dom";
import { Backdrop, type BackdropProps } from "@mui/material";
import { useOverlayPortalContext } from "@/lib/OverlayPortalContext";

export interface CustomBackdropProps extends BackdropProps {
  blur?: number;
  children?: ReactNode;
}

const CustomBackdrop = ({
  blur = 8,
  sx,
  children,
  container: _container,
  disablePortal: _disablePortal,
  ...props
}: CustomBackdropProps) => {
  const overlayPortal = useOverlayPortalContext();
  const finalSx = useMemo(
    () => ({
      color: "#CEABB1",
      zIndex: (theme: any) => theme.zIndex.modal + 1,
      bgcolor: "rgba(10, 10, 10, 0.75)",
      backdropFilter: `blur(${blur}px)`,
      position: overlayPortal?.target ? "absolute" : undefined,
      inset: overlayPortal?.target ? 0 : undefined,
      ...sx,
    }),
    [blur, overlayPortal?.target, sx],
  );

  const backdropElement = (
    <Backdrop
      sx={finalSx}
      {...props}
    >
      {children}
    </Backdrop>
  );

  if (overlayPortal?.target) {
    return createPortal(backdropElement, overlayPortal.target);
  }

  return backdropElement;
};

export default CustomBackdrop;
