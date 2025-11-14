"use client";

import { forwardRef } from 'react';
import { Typography, TypographyProps, useMediaQuery, useTheme } from '@mui/material';

type Breakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

type ResponsiveVariantMap = Partial<Record<Breakpoint, TypographyProps['variant']>>;

export interface CustomTypographyProps extends TypographyProps {
  responsive?: boolean;
  responsiveMap?: ResponsiveVariantMap;
}

const defaultVariantMap: ResponsiveVariantMap = {
  xs: 'body2',
  sm: 'body1',
  md: 'h6',
  lg: 'h5',
  xl: 'h4',
};

const CustomTypography = forwardRef<HTMLSpanElement, CustomTypographyProps>(
  (
    {
      responsive = false,
      responsiveMap = defaultVariantMap,
      variant = 'body1',
      sx,
      ...props
    },
    ref,
  ) => {
    const theme = useTheme();
    const upXL = useMediaQuery(theme.breakpoints.up('xl'));
    const upLG = useMediaQuery(theme.breakpoints.up('lg'));
    const upMD = useMediaQuery(theme.breakpoints.up('md'));
    const upSM = useMediaQuery(theme.breakpoints.up('sm'));

    let computedVariant = variant;

    if (responsive) {
      if (upXL && responsiveMap.xl) {
        computedVariant = responsiveMap.xl;
      } else if (upLG && responsiveMap.lg) {
        computedVariant = responsiveMap.lg;
      } else if (upMD && responsiveMap.md) {
        computedVariant = responsiveMap.md;
      } else if (upSM && responsiveMap.sm) {
        computedVariant = responsiveMap.sm;
      } else if (responsiveMap.xs) {
        computedVariant = responsiveMap.xs;
      }
    }

    return (
      <Typography
        ref={ref}
        variant={computedVariant}
        sx={{
          color: 'text.primary',
          lineHeight: 1.4,
          ...sx,
        }}
        {...props}
      />
    );
  },
);

CustomTypography.displayName = 'CustomTypography';

export default CustomTypography;
