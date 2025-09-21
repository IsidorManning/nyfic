"use client";
import { useState } from 'react';
import { Typography, Stack } from '@mui/material';
import { CustomButton } from '@/components/ui';
import CtaButton from '@/components/CtaButton';
import ConfirmDialog from '@/components/ConfirmDialog';
import DiscordInviteButton from '@/components/DiscordInviteButton';

export default function SubscriptionPanel({ userPlan, onCancel, cancelLoading }) {
  const [open, setOpen] = useState(false);
  const showDiscordInvite = userPlan === 'pro' && process.env.NEXT_PUBLIC_DISCORD_INVITE_URL;

  return (
    <Stack spacing={2}>
      <Typography variant="h6" className="text-pink">Subscription</Typography>
      <Typography className="text-primary">
        <strong>Current Plan:</strong> {userPlan === 'pro' ? 'Pro' : 'Free'}
      </Typography>
      {showDiscordInvite && (
        <Stack spacing={1}>
          <Typography variant="body2" className="text-primary">
            Your NuFeek Pro membership unlocks our private Discord community. Join fellow learners to swap tips, ask questions, and get announcements first.
          </Typography>
          <DiscordInviteButton size="md" className="self-start" />
        </Stack>
      )}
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
        <CtaButton />
      )}
    </Stack>
  );
}