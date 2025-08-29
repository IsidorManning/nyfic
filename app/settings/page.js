"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
import useNotionAuth from '@/lib/hooks/useNotionAuth';
import FieldMapper from '@/components/notion/FieldMapper';
import {
  TextField,
  Button,
  Paper,
  Typography,
  Box,
  Alert,
  IconButton,
  InputAdornment,
  Divider,
  Stack,
  Switch,
  FormControlLabel,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  IconUser,
  IconMail,
  IconLock,
  IconTrash,
  IconEye,
  IconEyeOff,
} from '@tabler/icons-react';
import ConfirmDialog from '@/components/ConfirmDialog';
import UpgradeButton from '@/components/UpgradeButton';
import { formatDateTime } from '@/lib/utils/time';
import { CustomTextField } from '@/components/ui';

export default function SettingsPage() {
  const { user, session } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isDark, setIsDark] = useState(true);
  const [themeLoading, setThemeLoading] = useState(true);
  const [userPlan, setUserPlan] = useState('');
  const [userRole, setUserRole] = useState('');
  const [aiDataConsent, setAiDataConsent] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [timezone, setTimezone] = useState('');
  // Notion integration state and helpers
  const { credential: notionCredential, connect: connectNotion, disconnect: disconnectNotion } = useNotionAuth();
  const [notionToken, setNotionToken] = useState(''); // token input field
  const [notionMessage, setNotionMessage] = useState(''); // status/error message
  const [notionLoading, setNotionLoading] = useState(false); // loading spinner for connect/disconnect

  useEffect(() => {
    if (user) {
      setUsername(user.user_metadata?.username || user.user_metadata?.full_name || '');
      setEmail(user.email || '');
      fetchSettings();
      fetchUserRole();
      fetchUserPlan();
    }
  }, [user]);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('theme_preference, ai_data_consent, timezone')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') {
          // No settings found, create default settings
          const defaultTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
          const { error: insertError } = await supabase
            .from('user_settings')
            .insert([{ user_id: user.id, theme_preference: 'dark', ai_data_consent: false, timezone: defaultTz }]);
          if (insertError) throw insertError;

          setIsDark(true);
          setAiDataConsent(false);
          setTimezone(defaultTz);
          document.documentElement.classList.remove('light');
          localStorage.setItem('theme', 'dark');
          localStorage.setItem('timezone', defaultTz);
        } else {
          throw error;
        }
      } else {
        const theme = data?.theme_preference || 'dark';
        setIsDark(theme === 'dark');
        setAiDataConsent(data?.ai_data_consent ?? false);
        const tz = data?.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        setTimezone(tz);
        document.documentElement.classList.toggle('light', theme === 'light');
        localStorage.setItem('theme', theme);
        localStorage.setItem('timezone', tz);
      }
    } catch (error) {
      console.error('Error fetching theme preference:', error);
      // Fallback to dark theme
      setIsDark(true);
      document.documentElement.classList.remove('light');
      localStorage.setItem('theme', 'dark');
    } finally {
      setThemeLoading(false);
    }
  };

  // Submit a manually pasted token to the connect API.
  const handleNotionConnect = async (e) => {
    e.preventDefault();
    setNotionMessage('');
    setNotionLoading(true);
    try {
      await connectNotion(notionToken);
      setNotionToken('');
    } catch (err) {
      setNotionMessage(err.message);
    } finally {
      setNotionLoading(false);
    }
  };

  // Disconnect current workspace credential.
  const handleNotionDisconnect = async () => {
    setNotionMessage('');
    setNotionLoading(true);
    try {
      await disconnectNotion();
    } catch (err) {
      setNotionMessage(err.message);
    } finally {
      setNotionLoading(false);
    }
  };

  const fetchUserPlan = async () => {
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('plan')
        .eq('user_id', user.id)
        .single();

      if (error) throw error
      setUserPlan(data.plan);

    } catch (error) {
      console.error('Unexpected error fetching user plan:', error);
    }
  }

  const handleConsentToggle = async () => {
    const newConsent = !aiDataConsent;
    setAiDataConsent(newConsent);
    try {
      const { error } = await supabase
        .from('user_settings')
        .upsert(
          {
            user_id: user.id,
            ai_data_consent: newConsent,
          },
          {
            onConflict: 'user_id',
            ignoreDuplicates: false,
          }
        );

      if (error) throw error;
    } catch (error) {
      console.error('Error updating consent:', error);
      setAiDataConsent(!newConsent);
      setMessage({
        type: 'error',
        text: 'Failed to update AI data consent. Please try again.',
      });
    }
  };

  const handleTimezoneChange = async (e) => {
    const tz = e.target.value;
    setTimezone(tz);
    localStorage.setItem('timezone', tz);
    try {
      const { error } = await supabase
        .from('user_settings')
        .upsert(
          {
            user_id: user.id,
            timezone: tz,
          },
          {
            onConflict: 'user_id',
            ignoreDuplicates: false,
          }
        );
      if (error) throw error;
    } catch (error) {
      console.error('Error updating timezone:', error);
      setMessage({ type: 'error', text: 'Failed to update timezone.' });
    }
  };

  const fetchUserRole = async () => {
    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .single();

      if (error) throw error
      setUserRole(data.role);

    } catch (error) {
      console.error('Unexpected error fetching user role:', error);
    }
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const { error } = await supabase.auth.updateUser({
        data: {
          username: username,
          full_name: username
        }
      });

      if (error) throw error;

      setMessage({ type: 'success', text: 'Profile updated successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEmail = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const { error } = await supabase.auth.updateUser({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` }
      });

      if (error) throw error;

      setMessage({ type: 'success', text: 'Email update initiated! Please check your email for confirmation.' });
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'Passwords do not match!' });
      setLoading(false);
      return;
    }

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      setMessage({ type: 'success', text: 'Password updated successfully!' });
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const { error } = await supabase.rpc('delete_user');
      if (error) throw error;

      await supabase.auth.signOut();
      window.location.href = '/';
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
      setLoading(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!session?.access_token) return;
    setCancelLoading(true);
    setMessage({ type: '', text: '' });
    try {
      const res = await fetch('/api/cancel-subscription', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to cancel, please contact support.');
      setMessage({ type: 'success', text: 'Subscription cancelled.' });
      fetchUserPlan();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setCancelLoading(false);
      setShowCancelDialog(false);
    }
  };

  const openDeleteDialog = () => {
    setShowDeleteDialog(true);
  };

  return (
    <Box className="min-h-screen p-8 bg-primary">
      <Box className="max-w-2xl mx-auto">
        <Typography variant="h4" component="h1" className="text-pink" gutterBottom>
          Settings
        </Typography>

        {/* Profile Section */}
        <Paper
          elevation={3}
          sx={{
            p: 4,
            mb: 4,
            bgcolor: 'var(--color-bg-secondary)',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'var(--color-border)'
          }}
        >
          <Stack spacing={4}>
            <Box>
              <Typography variant="h6" className="text-pink" gutterBottom>
                <IconUser className="inline-block mr-2" size={20} />
                Profile
              </Typography>

              {/* Username Form */}
              <form onSubmit={handleUpdateProfile}>
                <Stack spacing={2}>
                  <TextField
                    fullWidth
                    label="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    variant="outlined"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        color: 'var(--color-text-primary)',
                        '& fieldset': {
                          borderColor: 'var(--color-border)',
                          transition: 'border-color 0.2s'
                        },
                        '&:hover fieldset': {
                          borderColor: 'var(--color-pink)',
                          opacity: 0.7
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: 'var(--color-pink)'
                        },
                      },
                      '& .MuiInputLabel-root': {
                        color: 'var(--color-text-secondary)',
                        '&.Mui-focused': {
                          color: 'var(--color-pink)'
                        }
                      },
                    }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                    sx={{
                      bgcolor: 'var(--color-pink)',
                      color: 'var(--color-black)',
                      '&:hover': {
                        bgcolor: 'var(--color-pink)',
                        opacity: 0.9,
                        transform: 'scale(1.02)',
                      },
                      transition: 'all 0.2s ease-in-out',
                    }}
                  >
                    {loading ? 'Updating...' : 'Update Username'}
                  </Button>
                </Stack>
              </form>
            </Box>

            <Divider sx={{ borderColor: 'var(--color-border)' }} />

            {/* Email Form */}
            <Box>
              <Typography variant="h6" className="text-pink" gutterBottom>
                <IconMail className="inline-block mr-2" size={20} />
                Email
              </Typography>
              <form onSubmit={handleUpdateEmail}>
                <Stack spacing={2}>
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    variant="outlined"
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        color: 'var(--color-text-primary)',
                        '& fieldset': {
                          borderColor: 'var(--color-border)',
                          transition: 'border-color 0.2s'
                        },
                        '&:hover fieldset': {
                          borderColor: 'var(--color-pink)',
                          opacity: 0.7
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: 'var(--color-pink)'
                        },
                      },
                      '& .MuiInputLabel-root': {
                        color: 'var(--color-text-secondary)',
                        '&.Mui-focused': {
                          color: 'var(--color-pink)'
                        }
                      },
                    }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                    sx={{
                      bgcolor: 'var(--color-pink)',
                      color: 'var(--color-black)',
                      '&:hover': {
                        bgcolor: 'var(--color-pink)',
                        opacity: 0.9,
                        transform: 'scale(1.02)',
                      },
                      transition: 'all 0.2s ease-in-out',
                    }}
                  >
                    {loading ? 'Updating...' : 'Update Email'}
                  </Button>
                </Stack>
              </form>
            </Box>

            <Divider sx={{ borderColor: 'var(--color-border)' }} />

            {/* Password Form */}
            <Box>
              <Typography variant="h6" className="text-pink" gutterBottom>
                <IconLock className="inline-block mr-2" size={20} />
                Password
              </Typography>
              <form onSubmit={handleUpdatePassword}>
                <Stack spacing={2}>
                  <TextField
                    fullWidth
                    label="New Password"
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    variant="outlined"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowPassword(!showPassword)}
                            edge="end"
                            sx={{ color: 'var(--color-pink)' }}
                          >
                            {showPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        color: 'var(--color-text-primary)',
                        '& fieldset': {
                          borderColor: 'var(--color-border)',
                          transition: 'border-color 0.2s'
                        },
                        '&:hover fieldset': {
                          borderColor: 'var(--color-pink)',
                          opacity: 0.7
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: 'var(--color-pink)'
                        },
                      },
                      '& .MuiInputLabel-root': {
                        color: 'var(--color-text-secondary)',
                        '&.Mui-focused': {
                          color: 'var(--color-pink)'
                        }
                      },
                    }}
                  />
                  <TextField
                    fullWidth
                    label="Confirm Password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    variant="outlined"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            edge="end"
                            sx={{ color: 'var(--color-pink)' }}
                          >
                            {showConfirmPassword ? <IconEyeOff size={20} /> : <IconEye size={20} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        color: 'var(--color-text-primary)',
                        '& fieldset': {
                          borderColor: 'var(--color-border)',
                          transition: 'border-color 0.2s'
                        },
                        '&:hover fieldset': {
                          borderColor: 'var(--color-pink)',
                          opacity: 0.7
                        },
                        '&.Mui-focused fieldset': {
                          borderColor: 'var(--color-pink)'
                        },
                      },
                      '& .MuiInputLabel-root': {
                        color: 'var(--color-text-secondary)',
                        '&.Mui-focused': {
                          color: 'var(--color-pink)'
                        }
                      },
                    }}
                  />
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                    sx={{
                      bgcolor: 'var(--color-pink)',
                      color: 'var(--color-black)',
                      '&:hover': {
                        bgcolor: 'var(--color-pink)',
                        opacity: 0.9,
                        transform: 'scale(1.02)',
                      },
                      transition: 'all 0.2s ease-in-out',
                    }}
                  >
                    {loading ? 'Updating...' : 'Update Password'}
                  </Button>
                </Stack>
              </form>
            </Box>
          </Stack>

          {/* Message Display */}
          {message.text && (
            <Alert
              severity={message.type === 'success' ? 'success' : 'error'}
              sx={{
                mt: 2,
                bgcolor: message.type === 'success' ? 'var(--color-bg-tertiary)' : 'var(--color-bg-tertiary)',
                color: 'var(--color-text-primary)',
                '& .MuiAlert-icon': {
                  color: message.type === 'success' ? 'var(--color-pink)' : 'var(--color-pink)'
                }
              }}
            >
              {message.text}
            </Alert>
          )}
        </Paper>

        <Paper
          elevation={3}
          sx={{
            p: 4,
            mb: 4,
            bgcolor: 'var(--color-bg-secondary)',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'var(--color-border)'
          }}
        >
          <Stack spacing={4}>
            <Typography variant="h6" className="text-pink" gutterBottom>
              AI Features
            </Typography>
            <FormControlLabel
              control={
                <Switch
                  checked={aiDataConsent}
                  onChange={handleConsentToggle}
                  disabled={themeLoading}
                  sx={{
                    '& .MuiSwitch-switchBase.Mui-checked': {
                      color: 'var(--color-pink)',
                      '& + .MuiSwitch-track': {
                        backgroundColor: 'var(--color-pink)',
                      },
                    },
                  }}
                />
              }
              label={
                <Typography className="text-primary">
                  Enable AI-powered features
                </Typography>
              }
            />
          </Stack>
        </Paper>

        {/* Account Information */}
        <Paper
          elevation={3}
          sx={{
            p: 4,
            mb: 4,
            bgcolor: 'var(--color-bg-secondary)',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'var(--color-border)'
          }}
        >
          <Typography variant="h6" className="text-pink" gutterBottom>
            Account Information
          </Typography>
          <Stack spacing={2}>
            <Typography className="text-primary">
              <strong>Email:</strong> {user?.email}
            </Typography>
            <Typography className="text-primary">
              <strong>Provider:</strong> {user?.app_metadata?.provider || 'Email'}
            </Typography>
            <Typography className="text-primary">
              <strong>Last Sign In:</strong>{' '}
              {user?.last_sign_in_at ? formatDateTime(new Date(user.last_sign_in_at)) : 'N/A'}
            </Typography>
            <Typography className="text-primary">
              <strong>Role:</strong>{' '}
              {userRole || 'Not set'}
            </Typography>
          </Stack>
        </Paper>

        {/* Subscription Info */}
        <Paper
          elevation={3}
          sx={{
            p: 4,
            mb: 4,
            bgcolor: 'var(--color-bg-secondary)',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'var(--color-border)'
          }}
        >
          <Typography variant="h6" className="text-pink" gutterBottom>
            Subscription
          </Typography>
          <Stack spacing={2}>
            <Typography className="text-primary">
              <strong>Current Plan:</strong> {userPlan === 'pro' ? 'Pro' : 'Free'}
            </Typography>
            {userPlan === 'pro' ? (
              <Button
                variant="outlined"
                onClick={() => setShowCancelDialog(true)}
                disabled={cancelLoading}
                sx={{
                  color: 'var(--color-pink)',
                  borderColor: 'var(--color-pink)',
                  '&:hover': {
                    bgcolor: 'var(--color-pink)',
                    color: 'var(--color-black)',
                  },
                }}
              >
                {cancelLoading ? 'Cancelling...' : 'Cancel Subscription'}
              </Button>
            ) : (
              <UpgradeButton />
            )}
          </Stack>
          <ConfirmDialog
            isOpen={showCancelDialog}
            onClose={() => setShowCancelDialog(false)}
            onConfirm={handleCancelSubscription}
            title="Cancel Subscription"
            cancelText='Go back'
            message="This will immediately cancel your subscription and you will lose access to Pro features right away."
            confirmText="Cancel Subscription"
          />
        </Paper>

        {/* Notion Integration */}
        <Paper
          elevation={3}
          sx={{
            p: 4,
            mb: 4,
            bgcolor: 'var(--color-bg-secondary)',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'var(--color-border)'
          }}
        >
          <Typography variant="h6" className="text-pink" gutterBottom>
            Notion Integration
          </Typography>
          {notionCredential ? (
            <Box>
              <Typography className="text-primary">
                Connected to workspace: {notionCredential.workspace_name}
              </Typography>
              <Button
                variant="outlined"
                onClick={handleNotionDisconnect}
                disabled={notionLoading}
                sx={{
                  mt: 2,
                  color: 'var(--color-pink)',
                  borderColor: 'var(--color-pink)',
                  '&:hover': { bgcolor: 'var(--color-pink)', color: 'var(--color-black)' },
                }}
              >
                Disconnect
              </Button>
              <FieldMapper />
            </Box>
          ) : (
            <Box component="form" onSubmit={handleNotionConnect}
              sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
            >
              <CustomTextField
                label="Notion token (Internal Integration Secret)"
                size="small"
                type="password"
                fullWidth
                value={notionToken}
                onChange={(e) => setNotionToken(e.target.value)}
                sx={{ mt: 1 }}
              />
              {process.env.NOTION_AUTH_URL && process.env.NOTION_CLIENT_ID && (
                <Button
                  type="submit"
                  variant="outlined"
                  disabled={loading}
                  sx={{
                    bgcolor: 'var(--color-pink)',
                    color: 'var(--color-black)',
                    '&:hover': {
                      bgcolor: 'var(--color-pink)',
                      opacity: 0.9,
                      transform: 'scale(1.02)',
                    },
                    transition: 'all 0.2s ease-in-out',
                  }}
                  component="a"
                  href={`${process.env.NOTION_AUTH_URL}?client_id=${process.env.NOTION_CLIENT_ID}&response_type=code`}
                >
                  Connect with Notion
                </Button>
              )}
            </Box>
          )}
          <Typography variant="body2" className="text-secondary" sx={{ mt: 2 }}>
            Need a token?{' '}
            <a href="https://www.notion.com/help/create-integrations-with-the-notion-api" target="_blank" rel="noopener noreferrer" className="text-pink underline">
              Read Notion&apos;s guide here
            </a>
            .{' '}Scroll down to &ldquo;Create an internal integration&ldquo;
          </Typography>
          {notionMessage && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {notionMessage}
            </Alert>
          )}
        </Paper>

        {/* Delete Account Section */}
        <Paper
          elevation={3}
          sx={{
            p: 4,
            bgcolor: 'red',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'var(--color-border)'
          }}
        >
          <Typography variant="h6" className="text-white" gutterBottom>
            <IconTrash className="inline-block mr-2" size={20} />
            Danger Zone
          </Typography>
          <Typography className="text-white">
            Once you delete your account, there is no going back. Please be certain.
          </Typography>
          <Button
            variant="outlined"
            onClick={openDeleteDialog}
            disabled={loading}
            sx={{
              marginTop: "7px",
              color: 'white',
              borderColor: 'white',
              '&:hover': {
                borderColor: 'var(--color-black)',
                color: 'var(--color-black)',
                opacity: 0.9,
                transform: 'scale(1.02)',
              },
              transition: 'all 0.2s ease-in-out',
            }}
          >
            Delete Account
          </Button>
          <ConfirmDialog
            isOpen={showDeleteDialog}
            onClose={() => setShowDeleteDialog(false)}
            onConfirm={handleDeleteAccount}
            title="Delete Account"
            message="Are you sure you want to delete your account? This action cannot be undone."
          />
        </Paper>
      </Box>
    </Box>
  );
} 