// app/login/LoginPageClient.tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Button,
  FormControlLabel,
  Box,
  Typography,
  Container,
  Paper,
  Alert,
} from '@mui/material';
import { CustomCheckbox } from '@/components/ui';
import Link from 'next/link';
import AuthForm from '@/components/auth/AuthForm';
import SocialButtons from '@/components/auth/SocialButtons';

const supabase = createBrowserSupabase();

const LoginPageClient: React.FC = () => {
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialEmail, setInitialEmail] = useState('');
  const { signIn, session } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const confirmationEmailPrompt = searchParams?.get('confirm') === '1';
  const queryEmail = searchParams?.get('email') || '';

  useEffect(() => {
    if (queryEmail) {
      setInitialEmail(queryEmail);
      setRememberMe(false);
      return;
    }

    const savedEmail = localStorage.getItem('rememberEmail');
    if (savedEmail) {
      setInitialEmail(savedEmail);
      setRememberMe(true);
    }
  }, [queryEmail]);

  useEffect(() => {
    if (session) {
      router.refresh();
      router.replace('/dashboard');
    }
  }, [session, router]);

  const handleSubmit = async ({ email, password }: { email: string; password: string }) => {
    setError('');
    setLoading(true);

    try {
      const { error } = await signIn({ email, password });
      if (error) throw error as any;

      if (rememberMe) {
        localStorage.setItem('rememberEmail', email);
      } else {
        localStorage.removeItem('rememberEmail');
      }

      router.refresh();
      router.replace('/dashboard');
    } catch (err: any) {
      console.error('LoginPage: Login failed:', err);
      setError(err?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: 'google' | 'github' | 'discord' | 'notion') => {
    try {
      const options: { redirectTo: string; scopes?: string } = {
        redirectTo: `${window.location.origin}/auth/callback`,
      };

      if (provider === 'google') {
        options.scopes = 'openid email profile';
      }

      const { error } = await supabase.auth.signInWithOAuth({
        provider: provider as any,
        options,
      });
      if (error) throw error as any;
    } catch (err: any) {
      console.error('LoginPage: Social login failed:', err);
      setError(err?.message || 'Social login failed');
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
              Welcome back
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Sign in to continue tracking your study sessions
            </Typography>
          </Box>

          {confirmationEmailPrompt && (
            <Alert
              severity="info"
              sx={{
                mb: 2,
                borderRadius: 2,
                bgcolor: 'rgba(206,171,177,0.15)',
                color: 'white',
                '& .MuiAlert-icon': { color: '#CEABB1' },
              }}
            >
              Please confirm your email
              {queryEmail ? ` (${queryEmail})` : ''} using the &ldquo;Supabase Auth&ldquo; message
              in your inbox, then return here to log in.
            </Alert>
          )}

          <AuthForm
            onSubmit={handleSubmit}
            error={error}
            loading={loading}
            submitLabel="Continue"
            initialEmail={initialEmail}
          >
            <Box
              sx={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                mt: 1,
              }}
            >
              <FormControlLabel
                control={
                  <CustomCheckbox
                    checked={rememberMe}
                    onChange={(e: any) => {
                      const checked = e.target.checked as boolean;
                      setRememberMe(checked);
                      if (!checked) localStorage.removeItem('rememberEmail');
                    }}
                  />
                }
                label={<Typography color="text.secondary">Remember me</Typography>}
              />
              <Button href="/forgot-password" sx={{ textTransform: 'none' }}>
                Forgot password?
              </Button>
            </Box>
          </AuthForm>

          <SocialButtons onClick={handleSocialLogin} />

          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Don&apos;t have an account?{' '}
              <Button href="/signup" sx={{ textTransform: 'none' }}>
                Sign up
              </Button>
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center', mt: 2 }}>
            <Link href="/privacy" className="underline" style={{ color: 'inherit' }}>
              Privacy Policy
            </Link>
            {' | '}
            <Link href="/terms" className="underline" style={{ color: 'inherit' }}>
              Terms of Service
            </Link>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};

export default LoginPageClient;
