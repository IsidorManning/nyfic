"use client";
import { useState } from 'react';
import { Stack, Typography, Divider } from '@mui/material';
import { CustomTextField, CustomButton } from '@/components/ui';
import { updateUserProfile, updateUserEmail } from '@/lib/services/settingsService';

export default function AccountForm({ initialUsername = '', initialEmail = '', setMessage }) {
  const [username, setUsername] = useState(initialUsername);
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);

  const handleProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await updateUserProfile(username);
    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    }
    setLoading(false);
  };

  const handleEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await updateUserEmail(email);
    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      setMessage({ type: 'success', text: 'Email update initiated! Please check your email for confirmation.' });
    }
    setLoading(false);
  };

  return (
    <Stack spacing={4}>
      <Typography variant="h6" className="text-pink">Profile</Typography>
      <form onSubmit={handleProfile}>
        <Stack spacing={2}>
          <CustomTextField label="Username" value={username} onChange={(e) => setUsername(e.target.value)} fullWidth />
          <CustomButton type="submit" disabled={loading}>
            {loading ? 'Updating...' : 'Update Username'}
          </CustomButton>
        </Stack>
      </form>
      <Divider />
      <Typography variant="h6" className="text-pink">Email</Typography>
      <form onSubmit={handleEmail}>
        <Stack spacing={2}>
          <CustomTextField type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} fullWidth />
          <CustomButton type="submit" disabled={loading}>
            {loading ? 'Updating...' : 'Update Email'}
          </CustomButton>
        </Stack>
      </form>
    </Stack>
  );
}
