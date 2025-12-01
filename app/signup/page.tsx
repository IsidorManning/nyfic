"use client";
import React, { useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { useRouter } from 'next/navigation';
import { Box, Container, Paper, Typography } from '@mui/material';
import { CustomButton } from '@/components/ui';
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

  const handleSubmit = async ({ email, password }: { email: string; password: string }) => {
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
      if (error) throw error as any;

      if (data?.user && (data.user as any).identities?.length === 0) {
        setError('An account with this email already exists. Please sign in or use a different email.');
        return;
      }

      try {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        await fetch('/api/user/provision', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ timezone }),
        });
      } catch (e) {
        console.error('Provision defaults failed (non-fatal):', e);
      }
      const redirectSearch = new URLSearchParams({
        confirm: '1',
        email,
      });
      router.push(`/login?${redirectSearch.toString()}`);
    } catch (err: any) {
      if (err?.message && err.message.toLowerCase().includes('registered')) {
        setError('An account with this email already exists. Please sign in or use a different email.');
      } else {
        setError(err?.message || 'Signup failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSocialSignup = async (provider: 'google' | 'github' | 'discord' | 'notion') => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { access_type: 'offline', prompt: 'consent' },
          ...(provider === 'google'
            ? { scopes: 'openid email profile' }
            : {}),
        },
      });
      if (error) throw error as any;
    } catch (err: any) {
      setError(err?.message || 'Social signup failed');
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
          py: 6,
        }}
      >
        <Paper
          elevation={1}
          sx={{
            p: { xs: 3, sm: 4 },
            width: '100%',
            borderRadius: 3,
            bgcolor: 'background.paper',
          }}
        >
          <Box sx={{ textAlign: 'center', mb: 3 }}>
            <Typography variant="h4" component="h1" gutterBottom sx={{ color: '#CEABB1' }}>
              Create your account
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Start tracking your study sessions
            </Typography>
          </Box>

          <AuthForm
            onSubmit={handleSubmit}
            error={error}
            loading={loading}
            loadingContent={<LoadingIndicator message="Creating your focus space" />}
            submitLabel="Continue"
            beforePasswordFields={
              <CustomTextField
                label="Username"
                value={username}
                onChange={(e: any) => setUsername(e.target.value)}
                margin="none"
                required
                autoComplete="username"
              />
            }
          >
            <CustomTextField
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e: any) => setConfirmPassword(e.target.value)}
              margin="none"
              required
              autoComplete="new-password"
            />
          </AuthForm>

          <SocialButtons onClick={handleSocialSignup} />

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Already have an account?{' '}
              <CustomButton href="/login" sx={{ border: "none" }}>
                Log in
              </CustomButton>
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <p className='text-sm'>
              By creating an account, you agree to our{' '}
              <Link href="/terms" className="underline">Terms of Service</Link> and{' '}
              <Link href="/privacy" className="underline">Privacy Policy</Link>.
            </p>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}
