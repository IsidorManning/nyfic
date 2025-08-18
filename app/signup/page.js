"use client"
import React, { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { IconBrandGoogle, IconBrandGithub } from '@tabler/icons-react';
import { useAuth } from '@/lib/AuthContext';
import { useRouter } from 'next/navigation';
import {
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import Link from 'next/link';
import { LoadingIndicator } from '@/components/ui';

export default function Signup() {
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate passwords match
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    // Validate password strength
    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    // Validate username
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

      // Add user to user_roles table with default 'user' role
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert([
          { user_id: data.user.id, role: 'user' }
        ]);

      if (roleError) throw roleError;

      // Add user to subscriptions table with default 'free' role
      const { error: subError } = await supabase
        .from('subscriptions')
        .insert([
          { user_id: data.user.id, plan: 'free' }
        ]);

      if (subError) throw subError;

      const defaultTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const { error: SettingsError } = await supabase
        .from('user_settings')
        .insert([{ user_id: user.id, theme_preference: 'dark', ai_data_consent: false, timezone: defaultTz }]);

      if (SettingsError) throw SettingsError;

      // Redirect to dashboard on successful signup
      router.push('/');
    } catch (error) {
      if (error.message && error.message.toLowerCase().includes('registered')) {
        setError('An account with this email already exists. Please sign in or use a different email.');
      } else {
        setError(error.message);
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
          scopes: provider === 'google' ? 'openid email profile' : undefined
        }
      });
      if (error) throw error;
    } catch (error) {
      setError(error.message);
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
            bgcolor: 'background.paper',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'text.pink',
          }}
        >
          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h4" component="h1" color="pink" gutterBottom>
              Create your account
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Join us to start tracking your study sessions
            </Typography>
          </Box>

          {/* Error Message */}
          {error && (
            <Box sx={{ bgcolor: 'error.light', p: 2, borderRadius: 1, mb: 2 }}>
              <Typography color="white">{error}</Typography>
            </Box>
          )}

          {/* Social Signup Buttons */}
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<IconBrandGoogle sx={{ color: 'text.pink' }} />}
              onClick={() => handleSocialSignup('google')}
              sx={{
                textTransform: 'none',
                color: 'text.pink',
                borderColor: 'text.pink',
                '&:hover': {
                  backgroundColor: 'background.secondary',
                  opacity: 0.9,
                },
              }}
            >
              Sign up with Google
            </Button>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<IconBrandGithub sx={{ color: 'text.pink' }} />}
              onClick={() => handleSocialSignup('github')}
              sx={{
                textTransform: 'none',
                color: 'text.pink',
                borderColor: 'text.pink',
                '&:hover': {
                  backgroundColor: 'background.secondary',
                  opacity: 0.9,
                },
              }}
            >
              Sign up with GitHub
            </Button>
          </Box>

          <Box sx={{ textAlign: 'center', my: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Or sign up with email:
            </Typography>
          </Box>

          {/* Signup Form */}
          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              margin="normal"
              required
              autoComplete="email"
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'text.pink',
                  },
                  '&:hover fieldset': {
                    borderColor: 'text.pink',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'text.pink',
                  },
                },
                '& .MuiInputLabel-root': {
                  color: 'text.pink',
                },
                '& .MuiInputLabel-root.Mui-focused': {
                  color: 'text.pink',
                },
                '& .MuiInputBase-input': {
                  color: 'text.pink',
                },
              }}
            />
            <TextField
              fullWidth
              label="Username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              margin="normal"
              required
              autoComplete="username"
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'text.pink',
                  },
                  '&:hover fieldset': {
                    borderColor: 'text.pink',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'text.pink',
                  },
                },
                '& .MuiInputLabel-root': {
                  color: 'text.pink',
                },
                '& .MuiInputLabel-root.Mui-focused': {
                  color: 'text.pink',
                },
                '& .MuiInputBase-input': {
                  color: 'text.pink',
                },
              }}
            />
            <TextField
              fullWidth
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              margin="normal"
              required
              autoComplete="new-password"
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'text.pink',
                  },
                  '&:hover fieldset': {
                    borderColor: 'text.pink',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'text.pink',
                  },
                },
                '& .MuiInputLabel-root': {
                  color: 'text.pink',
                },
                '& .MuiInputLabel-root.Mui-focused': {
                  color: 'text.pink',
                },
                '& .MuiInputBase-input': {
                  color: 'text.pink',
                },
              }}
            />
            <TextField
              fullWidth
              label="Confirm Password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              margin="normal"
              required
              autoComplete="new-password"
              sx={{
                '& .MuiOutlinedInput-root': {
                  '& fieldset': {
                    borderColor: 'text.pink',
                  },
                  '&:hover fieldset': {
                    borderColor: 'text.pink',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: 'text.pink',
                  },
                },
                '& .MuiInputLabel-root': {
                  color: 'text.pink',
                },
                '& .MuiInputLabel-root.Mui-focused': {
                  color: 'text.pink',
                },
                '& .MuiInputBase-input': {
                  color: 'text.pink',
                },
              }}
            />

            <Button
              fullWidth
              variant="contained"
              type="submit"
              disabled={loading}
              sx={{
                mt: 3,
                mb: 2,
                py: 1.5,
                bgcolor: 'text.pink',
                '&:hover': {
                  bgcolor: 'text.pink',
                  opacity: 0.9,
                },
                '&:disabled': {
                  bgcolor: 'text.pink',
                  opacity: 0.5,
                },
              }}
            >
              {loading ? <LoadingIndicator /> : 'Create account'}
            </Button>

            <p className='text-white p-[10px]'>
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
          </Box>
        </Paper>
      </Box>
    </Container>
  );
};