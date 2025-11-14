"use client";

import { forwardRef } from 'react';
import Stack, { StackProps } from '@mui/material/Stack';

import { mergeSx } from './utils';

const CustomStack = forwardRef<HTMLDivElement, StackProps>(
  ({ spacing = 2, sx, ...props }, ref) => (
    <Stack ref={ref} spacing={spacing} {...props} sx={mergeSx({ width: '100%' }, sx)} />
  ),
);

CustomStack.displayName = 'CustomStack';

export default CustomStack;
