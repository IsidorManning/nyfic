"use client";
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import ConfirmDialog from './ConfirmDialog';
import { CustomButton } from './ui';
import { IconLock } from '@tabler/icons-react';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export default function AiConsentPopup({ children }) {
  const { user } = useAuth();
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [showBlocked, setShowBlocked] = useState(false);

  useEffect(() => {
    if (!user) return;
    const fetchConsent = async () => {
      const { data, error } = await supabase
        .from('user_settings')
        .select('ai_data_consent')
        .eq('user_id', user.id)
        .maybeSingle();
      if (data) setConsent(data.ai_data_consent);
      if (error && error.code !== 'PGRST116') {
        console.error('Consent fetch error', error);
      }
      setLoading(false);
    };
    fetchConsent();
  }, [user]);

  useEffect(() => {
    if (!loading && !consent) {
      const count = parseInt(localStorage.getItem('aiMessageCount') || '0', 10);
      if (count === 0) {
        setShowDialog(true);
      }
      setShowBlocked(true);
    } else if (consent) {
      setShowBlocked(false);
    }
  }, [loading, consent]);

  const handleAccept = async () => {
    if (!user) return;
    const { error } = await supabase
      .from('user_settings')
      .upsert(
        { user_id: user.id, ai_data_consent: true },
        { onConflict: 'user_id', ignoreDuplicates: false }
      );
    if (error) console.error('Consent update error', error);
    setConsent(true);
    setShowDialog(false);
  };

  const handleDecline = () => {
    setShowDialog(false);
    setShowBlocked(true);
  };

  const openDialog = () => {
    setShowDialog(true);
  };

  if (loading) return null;

  return (
    <>
      {children}
      {showBlocked && (
        <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-40 text-white p-4 text-center">
          <p className="mb-4">You need to consent to AI data usage to use this feature.</p>
          <CustomButton
            onClick={openDialog}
            className="px-4 py-2 bg-pink text-white rounded-md">

            Enable AI features <IconLock className=' ml-2 w-4' />
          </CustomButton>
        </div>
      )}
      <ConfirmDialog
        isOpen={showDialog}
        onClose={handleDecline}
        onConfirm={handleAccept}
        title="Enable AI features?"
        message="AI features use ChatGPT and your study data to personalize guidance. Do you consent?"
        confirmText="I Agree"
        cancelText="Not now"
      />
    </>
  );
}