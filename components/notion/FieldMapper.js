"use client";
import { useState, useEffect } from 'react';
import useNotionAuth from '@/lib/hooks/quizzes/useNotionAuth';
import {
  Box,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Alert,
  Stack,
} from '@mui/material';

// Component for selecting a Notion database and mapping its properties to
// flashcard fronts/backs.
export default function FieldMapper() {
  const { mappings, refreshMappings } = useNotionAuth();

  // Options fetched from Notion
  const [databases, setDatabases] = useState([]);
  // Current selection and mapping inputs
  const [selectedDb, setSelectedDb] = useState('');
  const [properties, setProperties] = useState([]);
  const [frontProp, setFrontProp] = useState('');
  const [backProp, setBackProp] = useState('');
  const [message, setMessage] = useState('');

  // Load list of databases when component mounts.
  useEffect(() => {
    const load = async () => {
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
        console.error(e);
        setMessage('Failed to load databases');
      }
    };
    load();
  }, []);

  // When user selects a database, fetch its available properties.
  const handleDbChange = async (id) => {
    setSelectedDb(id);
    setFrontProp('');
    setBackProp('');
    setProperties([]);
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
      console.error(e);
      setMessage('Failed to load properties');
    }
  };

  // Persist a mapping for the chosen database and properties.
  const handleSave = async () => {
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
      // Reset form and refresh list of saved mappings.
      setSelectedDb('');
      setFrontProp('');
      setBackProp('');
      setProperties([]);
      await refreshMappings();
      setMessage('Mapping saved');
    } catch (e) {
      setMessage(e.message);
    }
  };

  // Delete a mapping by ID.
  const handleDelete = async (id) => {
    const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
    await fetchWithAuth(`/api/notion/save-mapping?id=${id}`, { method: 'DELETE' });
    await refreshMappings();
  };

  // Import cards for a specific mapping.
  const handleImport = async (mapping) => {
    setMessage('');
    try {
      // Step 1: fetch card content from Notion
      const { fetchWithAuth } = await import('@/lib/utils/apiUtils');
      const fetchRes = await fetchWithAuth('/api/notion/fetch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ database_id: mapping.source_id, mapping_id: mapping.id }),
      });
      const fetchJson = await fetchRes.json();
      if (!fetchRes.ok) throw new Error(fetchJson.error || 'Fetch failed');

      // Step 2: persist fetched cards as flashcards
      const createRes = await fetchWithAuth('/api/notion/create-flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cards: fetchJson.cards,
          mapping_id: mapping.id,
          sync_cursor: fetchJson.sync_cursor,
        }),
      });
      const createJson = await createRes.json();
      if (!createRes.ok) throw new Error(createJson.error || 'Import failed');
      setMessage(`Imported ${createJson.count} cards`);
    } catch (e) {
      setMessage(e.message);
    }
  };

  return (
    <Box sx={{ mt: 4 }}>
      <Typography variant="subtitle1" className="text-primary" gutterBottom>
        Map Database Fields
      </Typography>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
        <FormControl size="small" sx={{ minWidth: 200 }}>
          <InputLabel id="db-label">Database</InputLabel>
          <Select labelId="db-label" value={selectedDb} label="Database" onChange={(e) => handleDbChange(e.target.value)}>
            <MenuItem value="">
              <em>Select</em>
            </MenuItem>
            {databases.map((db) => (
              <MenuItem key={db.id} value={db.id}>{db.title}</MenuItem>
            ))}
          </Select>
        </FormControl>
        {properties.length > 0 && (
          <>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel id="front-label">Front</InputLabel>
              <Select labelId="front-label" value={frontProp} label="Front" onChange={(e) => setFrontProp(e.target.value)}>
                {properties.map((p) => (
                  <MenuItem key={p} value={p}>{p}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel id="back-label">Back</InputLabel>
              <Select labelId="back-label" value={backProp} label="Back" onChange={(e) => setBackProp(e.target.value)}>
                {properties.map((p) => (
                  <MenuItem key={p} value={p}>{p}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button variant="contained" onClick={handleSave} disabled={!frontProp || !backProp}>
              Save Mapping
            </Button>
          </>
        )}
      </Stack>

      {mappings.length > 0 && (
        <Box sx={{ mt: 2 }}>
          <Typography variant="subtitle2" className="text-secondary" gutterBottom>
            Existing Mappings
          </Typography>
          {mappings.map((m) => (
            <Stack direction="row" spacing={1} alignItems="center" key={m.id} sx={{ mb: 1 }}>
              <Typography sx={{ flexGrow: 1 }}>
                {m.source_id} – {m.front_prop} → {m.back_prop}
              </Typography>
              <Button size="small" onClick={() => handleImport(m)}>Import</Button>
              <Button size="small" color="error" onClick={() => handleDelete(m.id)}>Delete</Button>
            </Stack>
          ))}
        </Box>
      )}
      {message && (
        <Alert severity="info" sx={{ mt: 2 }}>
          {message}
        </Alert>
      )}
    </Box>
  );
}