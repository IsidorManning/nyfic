"use client";

import { CircularProgress, Stack } from '@mui/material';

import CustomBackdrop, { CustomBackdropProps } from './CustomBackdrop';
import CustomTypography from './CustomTypography';

export interface CustomLoadingScreenProps
  extends Omit<CustomBackdropProps, 'children' | 'open'> {
  message?: string;
  open?: boolean;
}

const CustomLoadingScreen = ({
  message = 'Loading your study data…',
  open = true,
  ...backdropProps
}: CustomLoadingScreenProps) => (
  <CustomBackdrop open={open} {...backdropProps}>
    <Stack spacing={2} alignItems="center">
      <CircularProgress color="inherit" thickness={4} size={48} />
      {message ? (
        <CustomTypography variant="body2" color="inherit" align="center">
          {message}
        </CustomTypography>
      ) : null}
    </Stack>
  </CustomBackdrop>
);

export default CustomLoadingScreen;
