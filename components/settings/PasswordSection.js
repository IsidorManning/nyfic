"use client";
import { useState } from 'react';
import { Stack, Typography, IconButton, InputAdornment } from '@mui/material';
import { CustomTextField, CustomButton } from '@/components/ui';
import { IconEye, IconEyeOff } from '@tabler/icons-react';
import { updateUserPassword } from '@/lib/services/settingsService';

export default function PasswordSection({ setMessage }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handlePassword = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match!' });
      return;
    }
    setLoading(true);
    const { error } = await updateUserPassword(newPassword);
    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: 'Password updated successfully!' });
      setNewPassword('');
      setConfirmPassword('');
    }
    setLoading(false);
  };

  return (
    <Stack spacing={2} component="form" onSubmit={handlePassword}>
      <Typography variant="h6" className="text-pink">Password</Typography>
      <CustomTextField
        fullWidth
        label="New Password"
        type={showPassword ? 'text' : 'password'}
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton onClick={() => setShowPassword(!showPassword)} edge="end">
                {showPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <CustomTextField
        fullWidth
        label="Confirm Password"
        type={showConfirmPassword ? 'text' : 'password'}
        value={confirmPassword}
        onChange={(e) => setConfirmPassword(e.target.value)}
        InputProps={{
          endAdornment: (
            <InputAdornment position="end">
              <IconButton onClick={() => setShowConfirmPassword(!showConfirmPassword)} edge="end">
                {showConfirmPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
              </IconButton>
            </InputAdornment>
          ),
        }}
      />
      <CustomButton type="submit" disabled={loading}>
        {loading ? 'Updating...' : 'Update Password'}
      </CustomButton>
    </Stack>
  );
}