import React, { useState } from 'react';
import { Box, Typography } from '@mui/material';
import { CustomTextField, CustomButton } from '@/components/ui';

/**
 * Reusable authentication form handling email and password inputs.
 *
 * Props:
 * - onSubmit: function({ email, password }) => void
 * - error: string - optional error message
 * - submitLabel: string - text for submit button
 * - loading: boolean - disable button when true
 * - loadingContent: React node shown when loading
 * - initialEmail: string - optional initial value for email field
 * - children: React nodes rendered between password field and submit button
 */
const AuthForm = ({
  onSubmit,
  error = '',
  submitLabel = 'Submit',
  loading = false,
  loadingContent,
  initialEmail = '',
  children,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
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
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        margin="normal"
        required
        autoComplete="email"
      />
      <CustomTextField
        label="Password"
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        margin="normal"
        required
        autoComplete="current-password"
      />
      {children}
      <CustomButton
        fullWidth
        type="submit"
        disabled={loading}
        sx={{ mt: 3, mb: 2, py: 1.5 }}
      >
        {loading ? loadingContent || `${submitLabel}...` : submitLabel}
      </CustomButton>
    </Box>
  );
};

export default AuthForm;