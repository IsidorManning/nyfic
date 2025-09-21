"use client";
import { Typography, Stack } from '@mui/material';
import { CustomToggle } from '@/components/ui';

export default function ThemePreferences({ aiDataConsent, onConsentToggle }) {
  return (
    <Stack spacing={2}>
      <Typography variant="h6" className="text-pink">AI Features</Typography>
      <Stack direction="row" spacing={1} alignItems="center">
        <CustomToggle checked={aiDataConsent} onChange={onConsentToggle} />
        <Typography className="text-primary">Enable AI-powered features</Typography>
      </Stack>
    </Stack>
  );
}
