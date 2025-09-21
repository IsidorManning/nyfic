"use client"
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import useNotionAuth from '@/lib/hooks/quizzes/useNotionAuth';
import {
  Box,
  Paper,
  Typography,
  Alert,
  Stack,
  Button
} from '@mui/material';
import ConfirmDialog from '@/components/ConfirmDialog';
import { formatDateTime } from '@/lib/utils/time';
import AccountForm from '@/components/settings/AccountForm';
import PasswordSection from '@/components/settings/PasswordSection';
import ThemePreferences from '@/components/settings/ThemePreferences';
import NotionIntegration from '@/components/settings/NotionIntegration';
import SubscriptionPanel from '@/components/settings/SubscriptionPanel';
import {
  fetchOrCreateSettings,
  fetchUserPlan,
  fetchUserRole,
  upsertAiConsent,
  deleteUserAccount,
} from '@/lib/services/settingsService';

const supabase = createBrowserSupabase()

export default function SettingsPage() {
  const { user, session } = useAuth();
  const [message, setMessage] = useState({ type: '', text: '' });
  const [aiDataConsent, setAiDataConsent] = useState(false);
  const [userPlan, setUserPlan] = useState('');
  const [userRole, setUserRole] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const { credential: notionCredential, connect: connectNotion, disconnect: disconnectNotion } = useNotionAuth();
  const [notionToken, setNotionToken] = useState('');
  const [notionMessage, setNotionMessage] = useState('');
  const [notionLoading, setNotionLoading] = useState(false);

  const oauthUrl = (() => {
    if (!process.env.NOTION_AUTH_URL || !process.env.NOTION_CLIENT_ID) return null;
    try {
      const url = new URL(process.env.NOTION_AUTH_URL);
      url.searchParams.set('client_id', process.env.NOTION_CLIENT_ID);
      url.searchParams.set('response_type', 'code');
      return url.toString();
    } catch {
      return null;
    }
  })();

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      const { data } = await fetchOrCreateSettings(user.id);
      if (data) {
        setAiDataConsent(data.ai_data_consent ?? false);
        const theme = data.theme_preference || 'dark';
        const tz = data.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
        document.documentElement.classList.toggle('light', theme === 'light');
        localStorage.setItem('theme', theme);
        localStorage.setItem('timezone', tz);
      }
      const plan = await fetchUserPlan(user.id);
      if (!plan.error) setUserPlan(plan.data?.plan || '');
      const role = await fetchUserRole(user.id);
      if (!role.error) setUserRole(role.data?.role || '');
    };
    load();
  }, [user]);

  const handleConsentToggle = async () => {
    const newConsent = !aiDataConsent;
    setAiDataConsent(newConsent);
    const { error } = await upsertAiConsent(user.id, newConsent);
    if (error) {
      setAiDataConsent(!newConsent);
      setMessage({ type: 'error', text: 'Failed to update AI data consent. Please try again.' });
    }
  };

  const handleNotionConnect = async (e) => {
    e.preventDefault();
    setNotionMessage('');
    setNotionLoading(true);
    try {
      await connectNotion(notionToken);
      setNotionToken('');
      setNotionMessage('Connected! Head over to the Quiz page to import from Notion.');
    } catch (err) {
      setNotionMessage(err.message);
    } finally {
      setNotionLoading(false);
    }
  };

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
      const plan = await fetchUserPlan(user.id);
      if (!plan.error) setUserPlan(plan.data?.plan || '');
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setCancelLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    const { error } = await deleteUserAccount();
    if (error) {
      setMessage({ type: 'error', text: error.message });
    } else {
      await supabase.auth.signOut();
      window.location.href = '/';
    }
  };

  return (
    <Box className="min-h-screen p-8 bg-primary">
      <Box className="max-w-2xl mx-auto">
        <Typography variant="h4" component="h1" className="text-pink" gutterBottom>
          Settings
        </Typography>

        <Paper sx={{ p: 4, mb: 4, bgcolor: 'var(--color-bg-secondary)', borderRadius: 2, border: '1px solid', borderColor: 'var(--color-border)' }}>
          <SubscriptionPanel userPlan={userPlan} onCancel={handleCancelSubscription} cancelLoading={cancelLoading} />
        </Paper>

        <Paper sx={{ p: 4, mb: 4, bgcolor: 'var(--color-bg-secondary)', borderRadius: 2, border: '1px solid', borderColor: 'var(--color-border)' }}>
          <Typography variant="h6" className="text-pink" gutterBottom>
            Account Information
          </Typography>
          <Stack spacing={1}>
            <Typography className="text-primary"><strong>Email:</strong> {user?.email}</Typography>
            <Typography className="text-primary"><strong>Provider:</strong> {user?.app_metadata?.provider || 'Email'}</Typography>
            <Typography className="text-primary"><strong>Last Sign In:</strong> {user?.last_sign_in_at ? formatDateTime(new Date(user.last_sign_in_at)) : 'N/A'}</Typography>
            <Typography className="text-primary"><strong>Role:</strong> {userRole || 'Not set'}</Typography>
          </Stack>
        </Paper>

        {message.text && (
          <Alert severity={message.type} sx={{ mb: 2 }}>
            {message.text}
          </Alert>
        )}

        <Paper sx={{ p: 4, mb: 4, bgcolor: 'var(--color-bg-secondary)', borderRadius: 2, border: '1px solid', borderColor: 'var(--color-border)' }}>
          <AccountForm
            initialUsername={user?.user_metadata?.username || user?.user_metadata?.full_name || ''}
            initialEmail={user?.email || ''}
            setMessage={setMessage}
          />
        </Paper>

        <Paper sx={{ p: 4, mb: 4, bgcolor: 'var(--color-bg-secondary)', borderRadius: 2, border: '1px solid', borderColor: 'var(--color-border)' }}>
          <PasswordSection setMessage={setMessage} />
        </Paper>
        <Paper sx={{ p: 4, mb: 4, bgcolor: 'var(--color-bg-secondary)', borderRadius: 2, border: '1px solid', borderColor: 'var(--color-border)' }}>
          <ThemePreferences aiDataConsent={aiDataConsent} onConsentToggle={handleConsentToggle} />
        </Paper>

        <Paper sx={{ p: 4, mb: 4, bgcolor: 'var(--color-bg-secondary)', borderRadius: 2, border: '1px solid', borderColor: 'var(--color-border)' }}>
          <NotionIntegration
            notionCredential={notionCredential}
            notionToken={notionToken}
            setNotionToken={setNotionToken}
            notionMessage={notionMessage}
            notionLoading={notionLoading}
            handleNotionConnect={handleNotionConnect}
            handleNotionDisconnect={handleNotionDisconnect}
            oauthUrl={oauthUrl}
          />
        </Paper>
        <Paper sx={{ p: 4, bgcolor: 'red', borderRadius: 2, border: '1px solid', borderColor: 'var(--color-border)' }}>
          <Typography variant="h6" className="text-white" gutterBottom>
            Danger Zone
          </Typography>
          <Typography className="text-white">
            Once you delete your account, there is no going back. Please be certain.
          </Typography>
          <Button variant="outlined" onClick={() => setShowDeleteDialog(true)} sx={{ mt: 1, color: 'white', borderColor: 'white' }}>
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