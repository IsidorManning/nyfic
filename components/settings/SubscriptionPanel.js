"use client";
import { useState } from 'react';
import { Typography, Stack } from '@mui/material';
import { CustomButton } from '@/components/ui';
import UpgradeButton from '@/components/UpgradeButton';
import ConfirmDialog from '@/components/ConfirmDialog';

export default function SubscriptionPanel({ userPlan, onCancel, cancelLoading }) {
  const [open, setOpen] = useState(false);
  return (
    <Stack spacing={2}>
      <Typography variant="h6" className="text-pink">Subscription</Typography>
      <Typography className="text-primary">
        <strong>Current Plan:</strong> {userPlan === 'pro' ? 'Pro' : 'Free'}
      </Typography>
      {userPlan === 'pro' ? (
        <>
          <CustomButton variant="outlined" onClick={() => setOpen(true)} disabled={cancelLoading}>
            {cancelLoading ? 'Cancelling...' : 'Cancel Subscription'}
          </CustomButton>
          <ConfirmDialog
            isOpen={open}
            onClose={() => setOpen(false)}
            onConfirm={() => { setOpen(false); onCancel(); }}
            title="Cancel Subscription"
            cancelText='Go back'
            message="This will immediately cancel your subscription and you will lose access to Pro features right away."
            confirmText="Cancel Subscription"
          />
        </>
      ) : (
        <UpgradeButton />
      )}
    </Stack>
  );
}