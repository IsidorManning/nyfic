"use client";
import { useState, useEffect } from 'react';
import SlideInSidebar from '@/components/SlideInSidebar';
import { CustomTextField, CustomDropdown, CustomButton } from '@/components/ui';
import { Box, Alert, Stack } from '@mui/material';
import { useTopics } from '@/lib/hooks/useTopics';
import { useAuth } from '@/lib/AuthContext';

export default function NotionFlashcardEditSidebar({
  isOpen,
  onClose,
  initialSet,
  mapping,
  onSaved,
  onResynced,
}) {
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [title, setTitle] = useState('');
  const [topicId, setTopicId] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (initialSet) {
      setTitle(initialSet.title || '');
      setTopicId(initialSet.topic_id || '');
    }
    setMessage('');
  }, [initialSet, isOpen]);

  const handleSave = async () => {
    if (!onSaved) return;
    setLoading(true);
    try {
      const topicName =
        topics.find((t) => t.topic_id === topicId || t.id === topicId)?.name || null;
      await onSaved({ id: initialSet.id, title, topic_id: topicId || null, topic_name: topicName });
      setMessage('Saved');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResync = async () => {
    if (!onResynced) return;
    setLoading(true);
    setMessage('');
    try {
      const count = await onResynced({
        mappingId: mapping.id,
        databaseId: mapping.source_id,
        title,
        topic_id: topicId || null,
      });
      setMessage(`Synced ${count} cards`);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SlideInSidebar isOpen={isOpen} onClose={onClose} title="Edit Notion Flashcards">
      <Box className="p-4">
        <CustomTextField label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <CustomDropdown
          label="Topic"
          value={topicId}
          onChange={(e) => setTopicId(e.target.value)}
          options={topics.map((t) => ({ value: t.topic_id, label: t.name }))}
          sx={{ marginTop: 2 }}
        />
        <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ marginTop: 2, marginBottom: 2 }}>
          <CustomButton
            variant="outlined"
            onClick={handleResync}
            disabled={loading}
            sx={{ color: '#CEABB1', borderColor: '#CEABB1', '&:hover': { bgcolor: '#CEABB1', color: 'black' } }}
          >
            Re-sync
          </CustomButton>
          <CustomButton
            variant="contained"
            onClick={handleSave}
            disabled={loading}
            sx={{ bgcolor: '#CEABB1', color: 'black', '&:hover': { bgcolor: '#b88d93' } }}
          >
            Save
          </CustomButton>
        </Stack>
        {message && <Alert severity="info">{message}</Alert>}
      </Box>
    </SlideInSidebar>
  );
}