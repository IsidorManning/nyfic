"use client";
import { useEffect, useState } from 'react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { useAIPanel } from '@/lib/AIPanelContext';
import { supabase } from '@/lib/supabaseClient';

const AIOverlay = () => {
  const { isOpen, close } = useAIPanel();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const fetchSummary = async () => {
      setLoading(true);
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const res = await fetch('/api/ai-summary', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session?.access_token}`,
          },
        });
        if (res.ok) {
          const data = await res.json();
          setContent(data.summary);
        } else {
          setContent('Failed to fetch summary');
        }
      } catch (e) {
        setContent('Error contacting server');
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, [isOpen]);

  return (
    <SlideInSidebar isOpen={isOpen} onClose={close} title="AI Assistant">
      {loading ? (
        <p className="text-white">Generating...</p>
      ) : (
        <pre className="whitespace-pre-wrap text-white">{content}</pre>
      )}
    </SlideInSidebar>
  );
};

export default AIOverlay;