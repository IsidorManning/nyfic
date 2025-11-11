import React, { useState, type ReactNode, type FormEvent } from 'react';
import { Box, Typography } from '@mui/material';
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
};

const AuthForm = ({
  onSubmit,
  error = '',
  submitLabel = 'Continue',
  loading = false,
  loadingContent,
  initialEmail = '',
  children,
}: AuthFormProps) => {
  const [email, setEmail] = useState<string>(initialEmail);
  const [password, setPassword] = useState<string>('');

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
      <CustomTextField
        label="Email address"
        type="email"
        value={email}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmail(e.target.value)}
        margin="normal"
        required
        autoComplete="email"
      />
      <CustomTextField
        label="Password"
        type="password"
        value={password}
        onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.target.value)}
        margin="normal"
        required
        autoComplete="current-password"
      />
      {children}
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
