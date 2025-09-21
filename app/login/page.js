"use client";
import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import { useRouter } from 'next/navigation';
import {
  Button,
  FormControlLabel,
  Box,
  Typography,
  Container,
  Paper,
} from '@mui/material';
import { CustomCheckbox } from '@/components/ui';
import Link from 'next/link';
import AuthForm from '@/components/auth/AuthForm';
import SocialButtons from '@/components/auth/SocialButtons';

const supabase = createBrowserSupabase();

const LoginPage = () => {
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialEmail, setInitialEmail] = useState('');
  const { signIn, session } = useAuth();
  const router = useRouter();

  useEffect(() => {
    const savedEmail = localStorage.getItem('rememberEmail');
    if (savedEmail) {
      setInitialEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

  useEffect(() => {
    if (session) {
      router.refresh();
      router.replace('/dashboard');
    }
  }, [session, router]);

  const handleSubmit = async ({ email, password }) => {
    setError('');
    setLoading(true);

    try {
      const { error } = await signIn({ email, password });
      if (error) throw error;

      if (rememberMe) {
        localStorage.setItem('rememberEmail', email);
      } else {
        localStorage.removeItem('rememberEmail');
      }

      router.refresh();
      router.replace('/dashboard');
    } catch (err) {
      console.error('❌ LoginPage: Login failed:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider) => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          scopes: provider === 'google' ? 'openid email profile' : undefined,
        },
      });
      if (error) throw error;
    } catch (err) {
      console.error('❌ LoginPage: Social login failed:', err);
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
              Welcome back
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Sign in to continue tracking your study sessions
            </Typography>
            <Typography variant="body1" color="red">
              Google login is currently not working. A fix will hopefully come in a couple of hours, i just need to get some sleep.
            </Typography>
          </Box>

          <SocialButtons onClick={handleSocialLogin} />

          <AuthForm
            onSubmit={handleSubmit}
            error={error}
            loading={loading}
            submitLabel="Sign in"
            initialEmail={initialEmail}
          >
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 2 }}>
              <FormControlLabel
                control={
                  <CustomCheckbox
                    checked={rememberMe}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setRememberMe(checked);
                      if (!checked) {
                        localStorage.removeItem('rememberEmail');
                      }
                    }}
                  />
                }
                label={<Typography sx={{ color: 'text.pink' }}>Remember me</Typography>}
              />
              <Button
                href="/forgot-password"
                sx={{
                  textTransform: 'none',
                  color: 'text.pink',
                  '&:hover': {
                    backgroundColor: 'background.secondary',
                    opacity: 0.9,
                  },
                }}
              >
                Forgot password?
              </Button>
            </Box>
          </AuthForm>

          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Don&apos;t have an account?{' '}
              <Button
                href="/signup"
                sx={{
                  textTransform: 'none',
                  color: 'text.pink',
                  '&:hover': {
                    backgroundColor: 'background.secondary',
                    opacity: 0.9,
                  },
                }}
              >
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

export default LoginPage;