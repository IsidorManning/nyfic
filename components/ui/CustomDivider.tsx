"use client";

import Divider, { DividerProps } from '@mui/material/Divider';

import { mergeSx } from './utils';
import CustomTypography from './CustomTypography';

export interface CustomDividerProps extends DividerProps {
  label?: React.ReactNode;
}

const CustomDivider = ({ label, sx, children, orientation = 'horizontal', ...props }: CustomDividerProps) => (
  <Divider
    orientation={orientation}
    {...props}
    sx={mergeSx(
      {
        borderColor: 'rgba(255,255,255,0.08)',
        my: 1.5,
        '&::before, &::after': {
          borderColor: 'rgba(255,255,255,0.08)',
        },
      },
      sx,
    )}
  >
    {label ? (
      <CustomTypography variant="overline" sx={{ letterSpacing: 1, color: 'text.secondary' }}>
        {label}
      </CustomTypography>
    ) : (
      children ?? null
    )}
  </Divider>
);

export default CustomDivider;
