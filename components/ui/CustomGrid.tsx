"use client";

import { forwardRef } from 'react';
import Grid, { GridProps } from '@mui/material/Grid';

import { mergeSx } from './utils';

const CustomGrid = forwardRef<HTMLDivElement, GridProps>(
  ({ spacing = 2, columns = { xs: 12, sm: 12, md: 12 }, sx, ...props }, ref) => (
    <Grid
      ref={ref}
      {...props}
      spacing={props.container ? spacing : undefined}
      columns={props.container ? columns : props.columns}
      sx={mergeSx({ width: '100%' }, sx)}
    />
  ),
);

CustomGrid.displayName = 'CustomGrid';

export default CustomGrid;
