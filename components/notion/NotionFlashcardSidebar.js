"use client";
import { useState, useEffect, useMemo } from 'react';
import useNotionAuth from '@/lib/hooks/useNotionAuth';
import SlideInSidebar from '@/components/SlideInSidebar';
import LoadingIndicator from '@/components/ui/LoadingIndicator';
import { CustomDropdown, CustomTextField } from '@/components/ui';
import { Box, Typography, Button, Stack, Alert } from '@mui/material';
import { useAuth } from '@/lib/AuthContext';
import { useTopics } from '@/lib/hooks/useTopics';

export default function NotionFlashcardSidebar({ isOpen, onClose, onImported }) {
  const { mappings, refreshMappings } = useNotionAuth();
  const { user } = useAuth();
  const { topics } = useTopics(user);
  const [databases, setDatabases] = useState([]);
  const [selectedDb, setSelectedDb] = useState('');
  const [properties, setProperties] = useState([]);
  const [frontProp, setFrontProp] = useState('');
  const [backProp, setBackProp] = useState('');
  const [importTopic, setImportTopic] = useState('');
  const [importTitle, setImportTitle] = useState('Notion import');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Load databases when sidebar opens
  useEffect(() => {
    if (!isOpen) return;
    const load = async () => {
      setLoading(true);
      setMessage('');
      try {
        const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
        const res = await fetchWithAuth('/api/notion/databases');
        if (res.ok) {
          const json = await res.json();
          setDatabases(json.databases || []);
        } else {
          const json = await res.json();
          setMessage(json.error || 'Failed to load databases');
        }
      } catch (e) {
        setMessage('Failed to load databases');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isOpen]);

  const handleDbChange = async (id) => {
    setSelectedDb(id);
    setFrontProp('');
    setBackProp('');
    setProperties([]);
    if (!id) return;
    setLoading(true);
    try {
      const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
      const res = await fetchWithAuth(`/api/notion/database-properties?database_id=${id}`);
      if (res.ok) {
        const json = await res.json();
        setProperties(json.properties || []);
      } else {
        const json = await res.json();
        setMessage(json.error || 'Failed to load properties');
      }
    } catch (e) {
      setMessage('Failed to load properties');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    setMessage('');
    try {
      const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
      const res = await fetchWithAuth('/api/notion/save-mapping', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source_id: selectedDb,
          source_type: 'database',
          front_prop: frontProp,
          back_prop: backProp,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed');
      setSelectedDb('');
      setFrontProp('');
      setBackProp('');
      setProperties([]);
      await refreshMappings();
      setMessage('Mapping saved');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  const importMapping = async (mapping, topicId, setTitle) => {
    const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
    const fetchRes = await fetchWithAuth('/api/notion/fetch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ database_id: mapping.source_id, mapping_id: mapping.id }),
    });
    const fetchJson = await fetchRes.json();
    if (!fetchRes.ok) throw new Error(fetchJson.error || 'Fetch failed');

    const createRes = await fetchWithAuth('/api/notion/create-flashcards', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cards: fetchJson.cards,
        mapping_id: mapping.id,
        sync_cursor: fetchJson.sync_cursor,
        topic_id: topicId,
        set_title: setTitle,
      }),
    });
    const createJson = await createRes.json();
    if (!createRes.ok) throw new Error(createJson.error || 'Import failed');
    return createJson.count || 0;
  };

  const handleImport = async (mapping) => {
    if (!importTopic) {
      setMessage('Please select a topic before importing');
      return;
    }
    if (!importTitle.trim()) {
      setMessage('Please enter a title before importing');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const count = await importMapping(mapping, importTopic, importTitle.trim());
      await refreshMappings();
      setMessage(`Imported ${count} cards`);
      setImportTitle('Notion import');
      if (onImported) await onImported();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    setLoading(true);
    try {
      const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
      await fetchWithAuth(`/api/notion/save-mapping?id=${id}`, { method: 'DELETE' });
      await refreshMappings();
    } finally {
      setLoading(false);
    }
  };

  const handleResync = async (dbId) => {
    if (!importTopic) {
      setMessage('Please select a topic before importing');
      return;
    }
    if (!importTitle.trim()) {
      setMessage('Please enter a title before importing');
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const baseTitle = importTitle.trim();
      const dbMappings = mappings.filter((m) => m.source_id === dbId);
      let total = 0;
      for (const m of dbMappings) {
        const title = dbMappings.length > 1 ? `${baseTitle} (${m.front_prop} → ${m.back_prop})` : baseTitle;
        const c = await importMapping(m, importTopic, title);
        total += c;
      }
      await refreshMappings();
      if (onImported) await onImported();
      setImportTitle('Notion import');
      setMessage(`Synced ${total} cards`);
    } catch (e) {
      setMessage(e.message);
    } finally {
      setLoading(false);
    }
  };

  const grouped = useMemo(() => {
    const g = {};
    mappings.forEach((m) => {
      g[m.source_id] = g[m.source_id] || [];
      g[m.source_id].push(m);
    });
    return g;
  }, [mappings]);

  const getDbTitle = (id) => databases.find((d) => d.id === id)?.title || id;

  return (
    <SlideInSidebar isOpen={isOpen} onClose={onClose} title="Notion Flashcards">
      {loading ? (
        <LoadingIndicator text="Loading..." />
      ) : (
        <Box className="space-y-4 p-2">
          <Typography variant="subtitle1" className="text-primary" gutterBottom>
            Create Mapping
          </Typography>
          <Stack spacing={2} sx={{ mt: 2 }}>
            <CustomDropdown
              label="Database"
              onChange={(e) => handleDbChange(e.target.value)}
              options={databases.map((db) => ({ value: db.id, label: db.title }))}
              value={selectedDb}
            />
            {properties.length > 0 && (
              <Box>
                <Typography variant="subtitle2" className="text-secondary" sx={{ mb: 1 }}>
                  Vocabulary
                </Typography>
                <Stack direction="row" spacing={2}>
                  <CustomDropdown
                    label="Front"
                    onChange={(e) => setFrontProp(e.target.value)}
                    options={properties.map((p) => ({ value: p, label: p }))}
                    value={frontProp}
                    sx={{ minWidth: 160 }}
                  />
                  <CustomDropdown
                    label="Back"
                    onChange={(e) => setBackProp(e.target.value)}
                    options={properties.map((p) => ({ value: p, label: p }))}
                    value={backProp}
                    sx={{ minWidth: 160 }}
                  />
                </Stack>
                <Button
                  variant="contained"
                  onClick={handleSave}
                  disabled={!frontProp || !backProp}
                  sx={{ mt: 2, bgcolor: '#CEABB1', color: 'black', '&:hover': { bgcolor: '#b88d93' } }}
                >
                  Save Mapping
                </Button>
              </Box>
            )}
          </Stack>

          <Typography variant="subtitle1" className="text-primary" sx={{ mt: 4 }} gutterBottom>
            Import Options
          </Typography>
          <Stack spacing={2} sx={{ mt: 2 }}>
            <CustomTextField
              label="Title"
              value={importTitle}
              onChange={(e) => setImportTitle(e.target.value)}
            />
            <CustomDropdown
              label="Topic"
              value={importTopic}
              onChange={(e) => setImportTopic(e.target.value)}
              options={topics.map((t) => ({ value: t.topic_id, label: t.name }))}
            />
          </Stack>

          {Object.keys(grouped).length > 0 && (
            <Box sx={{ mt: 2 }}>
              {Object.entries(grouped).map(([dbId, list]) => (
                <Box key={dbId} sx={{ mb: 2 }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                    <Typography sx={{ flexGrow: 1 }} className="text-secondary">
                      {getDbTitle(dbId)}
                    </Typography>
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => handleResync(dbId)}
                      sx={{ bgcolor: '#CEABB1', color: 'black', '&:hover': { bgcolor: '#b88d93' } }}
                    >
                      Re-sync Database
                    </Button>
                  </Stack>
                  {list.map((m) => (
                    <Stack key={m.id} direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                      <Typography sx={{ flexGrow: 1 }} className="text-primary">
                        {m.front_prop} → {m.back_prop}
                      </Typography>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => handleImport(m)}
                        sx={{ color: '#CEABB1', borderColor: '#CEABB1', '&:hover': { bgcolor: '#CEABB1', color: 'black' } }}
                      >
                        {m.sync_cursor ? 'Re-sync Mapping' : 'Generate'}
                      </Button>
                      <Button size="small" color="error" onClick={() => handleDelete(m.id)}>
                        Delete
                      </Button>
                    </Stack>
                  ))}
                </Box>
              ))}
            </Box>
          )}
          {message && (
            <Alert severity="info" sx={{ mt: 2 }}>
              {message}
            </Alert>
          )}
        </Box>
      )}
    </SlideInSidebar>
  );
}
