"use client";
import { useState, useEffect } from 'react';
import { Grid, Card, CardContent, CardActions, IconButton, Button, Typography } from '@mui/material';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import { useAuth } from '@/lib/AuthContext';
import { fetchMaterials, deleteMaterial } from '@/lib/utils/materialUtils';
import { fetchFlashcards, generateFlashcardsFromMaterial } from '@/lib/utils/flashcardUtils';
import MaterialUploadSidebar from '@/components/materials/MaterialUploadSidebar';
import MaterialCard from '@/components/materials/MaterialCard';
import FlashcardSetSidebar from '@/components/flashcards/FlashcardSidebar';
import FlashcardStudy from '@/components/flashcards/FlashcardStudy';
import useFlashcards from '@/lib/hooks/useFlashcards';
import CustomTooltip from '@/components/CustomTooltip';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { supabase } from '@/lib/supabaseClient';

export default function MaterialsPage() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [studySet, setStudySet] = useState(null);
  const [setSidebarOpen, setSetSidebarOpen] = useState(false);
  const [editingSet, setEditingSet] = useState(null);
  const [materialForGen, setMaterialForGen] = useState(null);
  const { sets, addSet, editSet, removeSet, loadSets, addCard, editCard, removeCard, loadCards } = useFlashcards(user);

  const loadMaterials = async () => {
    if (!user) return;
    const { data } = await fetchMaterials(user.id);
    setMaterials(data || []);
  };

  useEffect(() => {
    loadMaterials();
  }, [user]);

  const handleDelete = async (id, fileUrl) => {
    let path = null;
    try {
      const match = /\/materials\/(.+)$/.exec(new URL(fileUrl).pathname);
      path = match ? match[1] : null;
    } catch (e) {
      console.error('Invalid material URL', e);
    }
    await deleteMaterial(id, path);
    // Remove the embedding for this material so it no longer appears in search
    const { data: sessionData } = await supabase.auth.getSession();
    await requestEmbeddingUpdate(
      'materials',
      { id },
      'delete',
      sessionData?.session?.access_token
    );
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  };

  const handleGenerate = (material) => {
    setMaterialForGen(material);
    setSetSidebarOpen(true);
  };

  const handleEditSet = async (set) => {
    const { data } = await fetchFlashcards(set.id);
    setEditingSet({ ...set, cards: data || [] });
    setSetSidebarOpen(true);
  };

  return (
    <div className="p-8 pt-24 space-y-16 bg-black min-h-screen">
      <div className="flex justify-between justify-center items-center">
        <h1 className="text-3xl font-bold text-white">Flashcards &amp; Quizzes</h1>
      </div>

      {studySet ? (
        <FlashcardStudy
          cards={studySet.cards}
          topicId={studySet.topic_id}
          setId={studySet.id}
          onFinish={() => setStudySet(null)}
        />
      ) : (
        <>
          <div className="space-y-4">
            <div className='flex justify-left items-center'>
              <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>Flashcard Sets</Typography>

              <CustomTooltip title="Flashcards & Quizzes: New flashcard set">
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
                      <Typography sx={{ color: 'white', fontWeight: 'bold' }}>
                        {set.title}
                      </Typography>
                      <Typography sx={{ color: 'white', opacity: 0.7 }}>
                        {set.topic_name || 'No topic'} • {set.cardCount} cards
                      </Typography>
                    </CardContent>
                    <CardActions>
                      <Button onClick={async () => {
                        const { data } = await fetchFlashcards(set.id);
                        setStudySet({ ...set, cards: data || [] });
                      }} sx={{ color: '#CEABB1' }}>Study</Button>
                      <Button onClick={() => handleEditSet(set)} sx={{ color: '#CEABB1' }}>Edit</Button>
                      <IconButton onClick={() => removeSet(set.id)} sx={{ color: 'red', marginLeft: 'auto' }}>
                        <IconTrash size={18} />
                      </IconButton>
                    </CardActions>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className='flex justify-left items-center'>
              <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>Materials</Typography>

              <CustomTooltip title="Flashcards & Quizzes: Upload material">
                <IconButton onClick={() => setUploadOpen(true)} sx={{ color: 'white', '&:hover': { color: '#CEABB1' } }}>
                  <IconPlus size={24} />
                </IconButton>
              </CustomTooltip>
            </div>
          </div>

          <div className="space-y-4">
            <Grid container spacing={2}>
              {materials.map((m) => (
                <Grid key={m.id}>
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
        onClose={() => {
          setSetSidebarOpen(false);
          setEditingSet(null);
          setMaterialForGen(null);
        }}
        initialSet={editingSet}
        materialId={materialForGen?.id}
        onGenerate={async (opts) => {
          if (!materialForGen) return;
          await generateFlashcardsFromMaterial(
            materialForGen.id,
            opts.numCards,
            opts.difficulty,
            opts.title,
            opts.topicId,
            opts.topicName
          );
          await loadSets();
          setSetSidebarOpen(false);
          setMaterialForGen(null);
        }}
        onSave={async ({ id, title, topic_id, topic_name, cards, deletedIds }) => {
          if (id) {
            await editSet(id, { title, topic_id, topic_name });
            for (const c of cards) {
              if (c.id) {
                await editCard(c.id, { question: c.question, answer: c.answer, topic_name });
              } else {
                await addCard({ set_id: id, question: c.question, answer: c.answer, topic_name });
              }
            }
            for (const d of deletedIds) {
              await removeCard(d);
            }
          } else {
            const { data: newSet } = await addSet({ title, topic_id, topic_name });
            if (newSet) {
              for (const c of cards) {
                await addCard({ set_id: newSet.id, question: c.question, answer: c.answer, topic_name });
              }
            }
          }
          await loadSets();
          setSetSidebarOpen(false);
          setEditingSet(null);
        }}
      />
    </div>
  );
}