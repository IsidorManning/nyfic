"use client";
import { useState, useEffect } from 'react';
import { Grid, Card, CardMedia, CardContent, CardActions, IconButton, Button, Typography } from '@mui/material';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useAuth } from '@/lib/AuthContext';
import { fetchMaterials, deleteMaterial } from '@/lib/utils/materialUtils';
import { fetchFlashcards, generateFlashcardsFromMaterial } from '@/lib/utils/flashcardUtils';
import MaterialUploadSidebar from '@/components/materials/MaterialUploadSidebar';
import MaterialCard from '@/components/materials/MaterialCard';
import FlashcardSetSidebar from '@/components/flashcards/FlashcardSetSidebar';
import FlashcardStudy from '@/components/flashcards/FlashcardStudy';
import useFlashcards from '@/lib/hooks/useFlashcards';
import CustomTooltip from '@/components/CustomTooltip';

export default function MaterialsPage() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [studySet, setStudySet] = useState(null);
  const [setSidebarOpen, setSetSidebarOpen] = useState(false);
  const { sets, addSet, loadSets } = useFlashcards(user);

  const loadMaterials = async () => {
    if (!user) return;
    const { data } = await fetchMaterials(user.id);
    setMaterials(data || []);
  };

  useEffect(() => {
    loadMaterials();
  }, [user]);

  const handleDelete = async (id, path) => {
    await deleteMaterial(id, path);
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  const handleGenerate = async (material) => {
    try {
      await generateFlashcardsFromMaterial(material.id);
      await loadSets();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-8 pt-24 space-y-8 bg-black min-h-screen">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-white">Flashcards &amp; Quizzes</h1>
      </div>

      {studySet ? (
        <FlashcardStudy cards={studySet.cards} topicId={studySet.topic_id} onFinish={() => setStudySet(null)} />
      ) : (
        <>
          <div className="space-y-4">
            <div className='flex justify-left items-center'>
              <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>Flashcard Sets</Typography>

              <CustomTooltip title="New flashcard set">
                <IconButton onClick={() => setSetSidebarOpen(true)} sx={{ color: 'white', '&:hover': { color: '#CEABB1' } }}>
                  <IconPlus size={24} />
                </IconButton>
              </CustomTooltip>
            </div>
            {sets.length === 0 ? (
              <p className="text-white/60">No sets yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sets.map((set) => (
                  <Card key={set.id} sx={{ bgcolor: 'black', border: '1px solid #2a2a2a' }}>
                    <CardContent>
                      <Typography sx={{ color: 'white', fontWeight: 'bold' }}>{set.title}</Typography>
                    </CardContent>
                    <CardActions>
                      <Button onClick={async () => { await loadSets(); }} sx={{ color: '#CEABB1' }}>Refresh</Button>
                      <Button onClick={async () => {
                        const { data } = await fetchFlashcards(set.id);
                        setStudySet({ ...set, cards: data || [] });
                      }} sx={{ color: '#CEABB1' }}>Study</Button>
                    </CardActions>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className='flex justify-left items-center'>
              <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>Materials</Typography>

              <CustomTooltip title="Upload material">
                <IconButton onClick={() => setUploadOpen(true)} sx={{ color: 'white', '&:hover': { color: '#CEABB1' } }}>
                  <IconPlus size={24} />
                </IconButton>
              </CustomTooltip>
            </div>
          </div>

          <div className="space-y-4">
            <Grid container spacing={2}>
              {materials.map((m) => (
                <Grid item xs={12} sm={6} md={4} key={m.id}>
                  <MaterialCard material={m} onDelete={handleDelete} onGenerate={handleGenerate} />
                </Grid>
              ))}
            </Grid>
          </div>
        </>
      )}

      <MaterialUploadSidebar
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={(m) => setMaterials((prev) => [m, ...prev])}
      />
      <FlashcardSetSidebar
        isOpen={setSidebarOpen}
        onClose={() => setSetSidebarOpen(false)}
        onSave={async (data) => {
          await addSet(data);
          setSetSidebarOpen(false);
        }}
      />
    </div>
  );
}