"use client";

import { Skeleton, SkeletonProps } from '@mui/material';

export type CustomSkeletonProps = SkeletonProps;

const CustomSkeleton = ({
  variant = 'rectangular',
  animation = 'wave',
  sx,
  ...props
}: CustomSkeletonProps) => (
  <Skeleton
    variant={variant}
    animation={animation}
    sx={{
      bgcolor: 'rgba(206, 171, 177, 0.12)',
      borderRadius: 3,
      ...sx,
    }}
    {...props}
  />
);

export default CustomSkeleton;
