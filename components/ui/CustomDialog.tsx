"use client";

import { ReactNode } from 'react';
import {
  Alert,
  AlertColor,
  AlertTitle,
  Dialog,
  DialogActions,
  DialogContent,
  DialogProps,
  Stack,
} from '@mui/material';

import CustomTypography from './CustomTypography';

export interface CustomDialogProps extends Omit<DialogProps, 'children' | 'title'> {
  severity?: AlertColor;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

const CustomDialog = ({
  severity = 'info',
  title,
  description,
  actions,
  maxWidth = 'sm',
  ...dialogProps
}: CustomDialogProps) => (
  <Dialog {...dialogProps} maxWidth={maxWidth} fullWidth>
    <DialogContent sx={{ p: 0 }}>
      <Alert
        severity={severity}
        icon={false}
        sx={{
          borderRadius: 3,
          bgcolor: 'background.default',
          color: 'text.primary',
          p: 4,
        }}
      >
        <Stack spacing={2}>
          {title && (typeof title === 'string' ? <AlertTitle>{title}</AlertTitle> : title)}
          {description &&
            (typeof description === 'string' ? (
              <CustomTypography variant="body1" color="text.secondary">
                {description}
              </CustomTypography>
            ) : (
              description
            ))}
        </Stack>
      </Alert>
    </DialogContent>
    {actions ? (
      <DialogActions sx={{ px: 4, py: 3 }}>{actions}</DialogActions>
    ) : null}
  </Dialog>
);

export default CustomDialog;
