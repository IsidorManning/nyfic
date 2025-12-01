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
import { mergeSx } from './utils';

export interface CustomDialogProps extends Omit<DialogProps, 'children' | 'title'> {
  severity?: AlertColor;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}

const paperBaseStyles = {
  backgroundColor: 'background.default',
  borderRadius: 3,
  border: '1px solid rgba(255,255,255,0.08)',
  boxShadow: '0px 28px 80px rgba(0,0,0,0.65)',
  overflow: 'hidden',
};

const CustomDialog = ({
  severity = 'info',
  title,
  description,
  actions,
  maxWidth = 'sm',
  PaperProps: paperProps,
  ...dialogProps
}: CustomDialogProps) => {
  const hasActions = Boolean(actions);
  return (
    <Dialog
      {...dialogProps}
      maxWidth={maxWidth}
      fullWidth
      disableScrollLock
      PaperProps={{
        ...paperProps,
        sx: mergeSx(paperBaseStyles, paperProps?.sx),
      }}
    >
      <DialogContent sx={{ p: 0, bgcolor: 'background.default' }}>
        <Alert
          severity={severity}
          icon={false}
          sx={{
            borderRadius: 0,
            bgcolor: 'transparent',
            color: 'text.primary',
            p: 4,
            '& .MuiAlertTitle-root': {
              fontWeight: 600,
            },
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
      {hasActions ? (
        <DialogActions
          sx={{
            px: 4,
            py: 3,
            bgcolor: 'background.default',
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {actions}
        </DialogActions>
      ) : null}
    </Dialog>
  );
};

export default CustomDialog;
