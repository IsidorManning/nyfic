"use client";

import { forwardRef, ReactNode } from 'react';
import { Backdrop, BackdropProps } from '@mui/material';

export interface CustomBackdropProps extends BackdropProps {
  blur?: number;
  children?: ReactNode;
}

const CustomBackdrop = forwardRef<HTMLDivElement, CustomBackdropProps>(
  ({ blur = 8, sx, children, ...props }, ref) => (
    <Backdrop
      ref={ref}
      sx={{
        color: '#CEABB1',
        zIndex: (theme) => theme.zIndex.modal + 1,
        bgcolor: 'rgba(10, 10, 10, 0.75)',
        backdropFilter: `blur(${blur}px)`,
        ...sx,
      }}
      {...props}
    >
      {children}
    </Backdrop>
  ),
);

CustomBackdrop.displayName = 'CustomBackdrop';

export default CustomBackdrop;
