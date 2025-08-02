"use client";
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import ConfirmDialog from './ConfirmDialog';

export default function AiConsentPopup({ children }) {
  const { user } = useAuth();
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);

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
  };

  return (
    <>
      {children}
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