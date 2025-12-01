import React, { useEffect, useState, type ReactNode, type FormEvent } from 'react';
import { Box, Typography, Stack } from '@mui/material';
import { CustomTextField, CustomButton } from '@/components/ui';

type SubmitArgs = { email: string; password: string };

type AuthFormProps = {
  onSubmit?: (args: SubmitArgs) => void | Promise<void>;
  error?: string;
  submitLabel?: string;
  loading?: boolean;
  loadingContent?: ReactNode;
  initialEmail?: string;
  children?: ReactNode;
  beforePasswordFields?: ReactNode;
};

const AuthForm = ({
  onSubmit,
  error = '',
  submitLabel = 'Continue',
  loading = false,
  loadingContent,
  initialEmail = '',
  children,
  beforePasswordFields,
}: AuthFormProps) => {
  const [email, setEmail] = useState<string>(initialEmail);
  const [password, setPassword] = useState<string>('');

  useEffect(() => {
    setEmail(initialEmail);
  }, [initialEmail]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSubmit?.({ email, password });
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      {error && (
        <Box sx={{ bgcolor: 'error.light', p: 2, borderRadius: 1, mb: 2 }}>
          <Typography color="white">{error}</Typography>
        </Box>
      )}
      <Stack spacing={1.5}>
        <CustomTextField
          label="Email address"
          type="email"
          value={email}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
          margin="none"
          required
          autoComplete="email"
        />
        {beforePasswordFields}
        <CustomTextField
          label="Password"
          type="password"
          value={password}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
          margin="none"
          required
          autoComplete="current-password"
        />
        {children}
      </Stack>
      <CustomButton
        fullWidth
        type="submit"
        disabled={loading}
        sx={{ mt: 3, mb: 2, py: 1.4, textTransform: 'none' }}
      >
        {loading ? loadingContent || `${submitLabel}...` : submitLabel}
      </CustomButton>
    </Box>
  );
};

export default AuthForm;
