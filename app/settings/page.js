"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { supabase } from '@/lib/supabaseClient';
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
  Card,
  CardContent,
  Stack,
  Switch,
  FormControlLabel
} from '@mui/material';
import { 
  IconUser, 
  IconMail, 
  IconLock, 
  IconTrash,
  IconEye,
  IconEyeOff,
  IconSun,
  IconMoon
} from '@tabler/icons-react';

export default function SettingsPage() {
  const { user } = useAuth();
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
  const [userRole, setUserRole] = useState('');

  useEffect(() => {
    if (user) {
      setUsername(user.user_metadata?.username || user.user_metadata?.full_name || '');
      setEmail(user.email || '');
      fetchThemePreference();
      fetchUserRole();
    }
  }, [user]);

  // Debug log for userRole changes
  useEffect(() => {
    console.log('Current user role:', userRole);
  }, [userRole]);

  const fetchThemePreference = async () => {
    try {
      const { data, error } = await supabase
        .from('user_settings')
        .select('theme_preference')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        if (error.code === 'PGRST116') {
          // No settings found, create default settings
          const { error: insertError } = await supabase
            .from('user_settings')
            .insert([{ user_id: user.id, theme_preference: 'dark' }]);

          if (insertError) throw insertError;
          
          setIsDark(true);
          document.documentElement.classList.remove('light');
          localStorage.setItem('theme', 'dark');
        } else {
          throw error;
        }
      } else {
        const theme = data?.theme_preference || 'dark';
        setIsDark(theme === 'dark');
        document.documentElement.classList.toggle('light', theme === 'light');
        localStorage.setItem('theme', theme);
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

  const handleThemeToggle = async () => {
    const newTheme = isDark ? 'light' : 'dark';
    setIsDark(!isDark);
    document.documentElement.classList.toggle('light', !isDark);
    localStorage.setItem('theme', newTheme);

    try {
      const { error } = await supabase
        .from('user_settings')
        .upsert(
          { 
            user_id: user.id, 
            theme_preference: newTheme 
          },
          { 
            onConflict: 'user_id',
            ignoreDuplicates: false
          }
        );

      if (error) throw error;
    } catch (error) {
      console.error('Error updating theme preference:', error);
      // Revert the theme if the update fails
      setIsDark(!isDark);
      document.documentElement.classList.toggle('light', isDark);
      localStorage.setItem('theme', isDark ? 'dark' : 'light');
      
      // Show error message to user
      setMessage({ 
        type: 'error', 
        text: 'Failed to save theme preference. Please try again.' 
      });
    }
  };

  const fetchUserRole = async () => {
    try {
      // Check if user exists
      if (!user || !user.id) {
        console.error('No user found. Please ensure you are logged in.');
        return;
      }

      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .single();
      
      if (error) {
        if (error.code === 'PGRST116') {
          console.error('No role found for this user');
          // If no role exists, let's create a default role
          const { data: insertData, error: insertError } = await supabase
            .from('user_roles')
            .insert([{ user_id: user.id, role: 'user' }])
            .select()
            .single();

          if (insertError) {
            console.error('Error creating default role:', insertError);
            return;
          }

          console.log('Created default role:', insertData);
          setUserRole(insertData.role);
        } else {
          console.error('Error fetching user role:', error.message);
        }
        return;
      }

      if (!data) {
        console.error('No role data returned');
        return;
      }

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
        email: email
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
    if (!window.confirm('Are you sure you want to delete your account? This action cannot be undone.')) {
      return;
    }

    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const { error } = await supabase.auth.admin.deleteUser(user.id);
      if (error) throw error;

      // Sign out the user after successful deletion
      await supabase.auth.signOut();
      window.location.href = '/';
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
      setLoading(false);
    }
  };

  return (
    <Box className="min-h-screen p-8 bg-primary">
      <Box className="max-w-2xl mx-auto">
        <Typography variant="h4" component="h1" className="text-pink" gutterBottom>
          Settings
        </Typography>

        {/* Theme Section (removed fornow)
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
                {isDark ? (
                  <IconMoon className="inline-block mr-2" size={20} />
                ) : (
                  <IconSun className="inline-block mr-2" size={20} />
                )}
                Theme
              </Typography>
              <FormControlLabel
                control={
                  <Switch
                    checked={isDark}
                    onChange={handleThemeToggle}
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
                    {isDark ? 'Dark Mode' : 'Light Mode'}
                  </Typography>
                }
              />
            </Box>
          </Stack>
        </Paper>
          */}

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
              {user?.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleString() : 'N/A'}
            </Typography>
            <Typography className="text-primary">
              <strong>Role:</strong>{' '}
              {userRole || 'Not set'}
            </Typography>
          </Stack>
        </Paper>

        {/* Delete Account Section */}
        <Paper 
          elevation={3} 
          sx={{ 
            p: 4, 
            bgcolor: 'var(--color-bg-secondary)',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'var(--color-border)'
          }}
        >
          <Typography variant="h6" className="text-pink" gutterBottom>
            <IconTrash className="inline-block mr-2" size={20} />
            Danger Zone
          </Typography>
          <Typography className="text-primary">
            Once you delete your account, there is no going back. Please be certain.
          </Typography>
          <Button
            variant="outlined"
            onClick={handleDeleteAccount}
            disabled={loading}
            sx={{
              color: 'var(--color-pink)',
              borderColor: 'var(--color-pink)',
              '&:hover': {
                borderColor: 'var(--color-pink)',
                bgcolor: 'var(--color-pink)',
                color: 'var(--color-black)',
                opacity: 0.9,
                transform: 'scale(1.02)',
              },
              transition: 'all 0.2s ease-in-out',
            }}
          >
            Delete Account
          </Button>
        </Paper>
      </Box>
    </Box>
  );
} 