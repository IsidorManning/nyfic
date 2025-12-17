"use client";

import { ReactNode, useMemo } from "react";
import { createPortal } from "react-dom";
import { Backdrop, type BackdropProps } from "@mui/material";
import type { SxProps, Theme } from "@mui/material/styles";
import { useOverlayPortalContext } from "@/lib/OverlayPortalContext";

export interface CustomBackdropProps extends BackdropProps {
  blur?: number;
  children?: ReactNode;
}

const CustomBackdrop = ({
  blur = 8,
  sx,
  children,
  ...props
}: CustomBackdropProps) => {
  const overlayPortal = useOverlayPortalContext();
  const targetNode = overlayPortal?.target ?? null;
  const finalSx = useMemo<SxProps<Theme>>(() => {
    const baseStyles: SxProps<Theme> = {
      color: "#CEABB1",
      zIndex: (theme) => theme.zIndex.modal + 1,
      bgcolor: "rgba(10, 10, 10, 0.75)",
      backdropFilter: `blur(${blur}px)`,
      ...(targetNode ? { position: "absolute", inset: 0 } : {}),
    };
    const extra = Array.isArray(sx) ? sx : sx ? [sx] : [];
    return [baseStyles, ...extra];
  }, [blur, sx, targetNode]);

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
