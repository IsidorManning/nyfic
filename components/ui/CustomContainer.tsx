"use client";

import { forwardRef } from 'react';
import Container, { ContainerProps } from '@mui/material/Container';

import { mergeSx } from './utils';

const CustomContainer = forwardRef<HTMLDivElement, ContainerProps>(
  ({ maxWidth = 'lg', disableGutters = false, sx, ...props }, ref) => (
    <Container
      ref={ref}
      maxWidth={maxWidth}
      disableGutters={disableGutters}
      {...props}
      sx={mergeSx(
        {
          width: '100%',
          px: { xs: 2, md: disableGutters ? 0 : 4 },
          py: { xs: 2, md: 3 },
          mx: 'auto',
        },
        sx,
      )}
    />
  ),
);

CustomContainer.displayName = 'CustomContainer';

export default CustomContainer;
