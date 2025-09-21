"use client";
import React, { useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { useRouter } from 'next/navigation';
import { Box, Button, Container, Paper, Typography } from '@mui/material';
import Link from 'next/link';
import AuthForm from '@/components/auth/AuthForm';
import SocialButtons from '@/components/auth/SocialButtons';
import { LoadingIndicator, CustomTextField } from '@/components/ui';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export default function SignupPage() {
  const [username, setUsername] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const router = useRouter();

  const handleSubmit = async ({ email, password }) => {
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (!username.trim()) {
      setError('Username is required');
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await signUp({ email, password, username });
      if (error) throw error;

      if (data?.user && data.user.identities?.length === 0) {
        setError('An account with this email already exists. Please sign in or use a different email.');
        return;
      }

      const { error: roleError } = await supabase
        .from('user_roles')
        .insert([{ user_id: data.user.id, role: 'user' }]);
      if (roleError) throw roleError;

      const { error: subError } = await supabase
        .from('subscriptions')
        .insert([{ user_id: data.user.id, plan: 'free' }]);
      if (subError) throw subError;

      const defaultTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const { error: SettingsError } = await supabase
        .from('user_settings')
        .insert([
          {
            user_id: data.user.id,
            theme_preference: 'dark',
            ai_data_consent: false,
            timezone: defaultTz,
            badges: [],
          },
        ]);
      if (SettingsError) throw SettingsError;
      router.push('/');
    } catch (err) {
      if (err.message && err.message.toLowerCase().includes('registered')) {
        setError('An account with this email already exists. Please sign in or use a different email.');
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialSignup = async (provider) => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `/`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
          scopes: provider === 'google' ? 'openid email profile' : undefined,
        },
      });
      if (error) throw error;
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Container maxWidth="sm">
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          py: 4,
        }}
        className="rounded-xl"
      >
        <Paper
          elevation={3}
          sx={{
            p: 4,
            width: '100%',
            borderRadius: 2,
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'text.pink',
          }}
        >
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h4" component="h1" color="pink" gutterBottom>
              Create an account
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Start tracking your study sessions
            </Typography>
          </Box>

          <SocialButtons onClick={handleSocialSignup} />

          <AuthForm
            onSubmit={handleSubmit}
            error={error}
            loading={loading}
            loadingContent={<LoadingIndicator />}
            submitLabel="Create account"
          >
            <CustomTextField
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              margin="normal"
              required
              autoComplete="username"
            />
            <CustomTextField
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              margin="normal"
              required
              autoComplete="new-password"
            />
          </AuthForm>

          <p className="text-white p-[10px]">
            By creating an account or using our services, you agree to our{' '}
            <Link href="/terms" className="underline">Terms of Service</Link> and{' '}
            <Link href="/privacy" className="underline">Privacy Policy</Link>.
          </p>

          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Already have an account?{' '}
              <Button
                href="/login"
                sx={{
                  textTransform: 'none',
                  color: 'text.pink',
                  '&:hover': {
                    backgroundColor: 'background.secondary',
                    opacity: 0.9,
                  },
                }}
              >
                Sign in
              </Button>
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}