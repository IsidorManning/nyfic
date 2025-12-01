"use client";

import React from 'react';
import Stack from '@mui/material/Stack';
import { CustomButton, CustomDialog } from '@/components/ui';

interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmText?: string;
  cancelText?: string;
}

const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Confirm',
  message = 'Are you sure?',
  confirmText = 'Delete',
  cancelText = 'Cancel',
}) => (
  <CustomDialog
    open={isOpen}
    onClose={onClose}
    severity="warning"
    title={title}
    description={message}
    actions={(
      <Stack direction="row" spacing={2} justifyContent="flex-end" width="100%">
        <CustomButton variant="outlined" onClick={onClose} sx={{ borderColor: 'text.secondary', color: 'text.secondary' }}>
          {cancelText}
        </CustomButton>
        <CustomButton
          onClick={onConfirm}
          variant="contained"
          sx={{
            color: '#ff6b6b',
            borderColor: '#ff6b6b',
            bgcolor: 'rgba(255,107,107,0.16)',
            '&:hover': {
              bgcolor: 'rgba(255,107,107,0.24)',
              borderColor: '#ff6b6b',
            },
          }}
        >
          {confirmText}
        </CustomButton>
      </Stack>
    )}
  />
);

export default ConfirmDialog;
