"use client"
import { useState } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useRouter } from 'next/navigation';
import { Container, Box, Paper, Typography, TextField, Button } from '@mui/material';
import { LoadingIndicator } from '@/components/ui';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setMessage('Check your email for password reset instructions.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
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
              Reset your password
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Enter the email associated with your account
            </Typography>
          </Box>

          {message && (
            <Box sx={{ bgcolor: 'background.secondary', p: 2, borderRadius: 1, mb: 2 }}>
              <Typography color="text.pink">{message}</Typography>
            </Box>
          )}

          <Box component="form" onSubmit={handleSubmit}>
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
              {loading ? <LoadingIndicator /> : 'Send reset link'}
            </Button>
            <Box sx={{ textAlign: 'center' }}>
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
                Back to sign in
              </Button>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Container>
  );
}