"use client";
import { useState, useEffect } from 'react';
import { Grid, Card, CardContent, CardActions, IconButton, Button, Typography } from '@mui/material';
import { IconPlus, IconTrash, IconSparkles, IconBrandNotion } from '@tabler/icons-react';
import ConfirmDialog from '@/components/ConfirmDialog';
import AverageScoreChart from '@/components/quizzes/AverageScoreChart';
import SetDistributionChart from '@/components/quizzes/SetDistributionChart';
import { useAuth } from '@/lib/AuthContext';
import { fetchMaterials, deleteMaterial } from '@/lib/utils/materialUtils';
import { fetchFlashcards, generateFlashcards } from '@/lib/utils/flashcardUtils';
import MaterialUploadSidebar from '@/components/materials/MaterialUploadSidebar';
import MaterialCard from '@/components/materials/MaterialCard';
import FlashcardSetSidebar from '@/components/quizzes/FlashcardSidebar';
import FlashcardStudy from '@/components/quizzes/FlashcardStudy';
import useFlashcards from '@/lib/hooks/useFlashcards';
import CustomTooltip from '@/components/CustomTooltip';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { supabase } from '@/lib/supabaseClient';
import NotionFlashcardSidebar from '@/components/notion/NotionFlashcardSidebar';

export default function QuizzesPage() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [studySet, setStudySet] = useState(null);
  const [setSidebarOpen, setSetSidebarOpen] = useState(false);
  const [editingSet, setEditingSet] = useState(null);
  const [materialForGen, setMaterialForGen] = useState(null);
  const [aiGenMode, setAiGenMode] = useState(false);
  const [setToDelete, setSetToDelete] = useState(null);
  const [notionOpen, setNotionOpen] = useState(false);
  const { sets, quizAttempts, addSet, editSet, removeSet, loadSets, addCard, editCard, removeCard, loadCards } = useFlashcards(user);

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
    setAiGenMode(true);
    setSetSidebarOpen(true);
  };

  const handleEditSet = async (set) => {
    const { data } = await fetchFlashcards(set.id);
    setEditingSet({ ...set, cards: data || [] });
    setAiGenMode(false);
    setSetSidebarOpen(true);
  };

  const handleDeleteSet = (set) => {
    setSetToDelete(set);
  };

  const confirmDeleteSet = async () => {
    if (setToDelete) {
      await removeSet(setToDelete.id);
      setSetToDelete(null);
    }
  };

  const totalCards = sets.reduce((sum, s) => sum + (s.cardCount || 0), 0);
  const totalAttempts = quizAttempts.length;
  const avgScore = totalAttempts
    ? Math.round(
      quizAttempts.reduce((sum, a) => sum + (a.score || 0), 0) / totalAttempts
    )
    : 0;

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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-[#1a1a1a] p-4 rounded">
              <p className="text-white/60 text-sm">Total Sets</p>
              <p className="text-2xl font-bold text-white">{sets.length}</p>
            </div>
            <div className="bg-[#1a1a1a] p-4 rounded">
              <p className="text-white/60 text-sm">Total Cards</p>
              <p className="text-2xl font-bold text-white">{totalCards}</p>
            </div>
            <div className="bg-[#1a1a1a] p-4 rounded">
              <p className="text-white/60 text-sm">Quiz Attempts</p>
              <p className="text-2xl font-bold text-white">{totalAttempts}</p>
            </div>
            <div className="bg-[#1a1a1a] p-4 rounded">
              <p className="text-white/60 text-sm">Avg Quiz Score</p>
              <p className="text-2xl font-bold text-white">{avgScore}%</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <div className="bg-[#1a1a1a] p-4 rounded h-64">
              <AverageScoreChart score={avgScore} />
            </div>
            <div className="bg-[#1a1a1a] p-4 rounded h-64">
              <SetDistributionChart sets={sets} />
            </div>
          </div>
          <div className="space-y-4">
            <div className='flex justify-left items-center gap-2'></div>
            <div className='flex justify-left items-center'>
              <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>Flashcard Sets</Typography>

              <CustomTooltip title="Flashcards & Quizzes: New flashcard set">
                <IconButton onClick={() => { setAiGenMode(false); setSetSidebarOpen(true); }} sx={{ color: 'white', '&:hover': { color: '#CEABB1' } }}>
                  <IconPlus size={24} />
                </IconButton>
              </CustomTooltip>
              <CustomTooltip title="Generate with AI">
                <IconButton onClick={() => { setAiGenMode(true); setSetSidebarOpen(true); }} sx={{ color: 'white', '&:hover': { color: '#CEABB1' } }}>
                  <IconSparkles size={24} />
                </IconButton>
              </CustomTooltip>
              <CustomTooltip title="Import from Notion">
                <IconButton onClick={() => setNotionOpen(true)} sx={{ color: 'white', '&:hover': { color: '#CEABB1' } }}>
                  <IconBrandNotion size={24} />
                </IconButton>
              </CustomTooltip>
            </div>
            {sets.length === 0 ? (
              <p className="text-white/60">No sets yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {sets.map((set) => (
                  <Card key={set.id} sx={{ bgcolor: '#1a1a1a', border: '1px solid #2a2a2a' }}>
                    <CardContent>
                      <Typography sx={{ color: 'white', fontWeight: 'bold' }}>
                        {set.title}
                      </Typography>
                      <Typography sx={{ color: 'white', opacity: 0.7 }}>
                        {set.topic_name || 'No topic'} • {set.cardCount} cards
                      </Typography>
                      <Typography sx={{ color: 'white', opacity: 0.7, fontSize: '0.8rem' }}>
                        Created {new Date(set.created_at).toLocaleDateString()}
                      </Typography>
                      <Typography sx={{ color: 'white', opacity: 0.7, fontSize: '0.8rem' }}>
                        Last studied {set.lastStudied ? new Date(set.lastStudied).toLocaleDateString() : 'Never'} • {set.studyCount || 0} sessions
                      </Typography>
                    </CardContent>
                    <CardActions>
                      <Button
                        onClick={async () => {
                          const { data } = await fetchFlashcards(set.id);
                          setStudySet({ ...set, cards: data || [] });
                        }}
                        variant="contained"
                        sx={{ bgcolor: '#CEABB1', color: 'black', '&:hover': { bgcolor: '#b88d93' } }}
                      >
                        Study
                      </Button>
                      <Button
                        onClick={() => handleEditSet(set)}
                        variant="outlined"
                        sx={{ color: '#CEABB1', borderColor: '#CEABB1', '&:hover': { bgcolor: '#CEABB1', color: 'black' } }}
                      >
                        Edit
                      </Button>
                      <IconButton onClick={() => handleDeleteSet(set)} sx={{ color: 'red', marginLeft: 'auto' }}>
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
          setAiGenMode(false);
        }}
        initialSet={editingSet}
        materialId={materialForGen?.id}
        allowAIGeneration={aiGenMode}
        onGenerate={async (opts) => {
          await generateFlashcards(
            materialForGen?.id,
            opts.numCards,
            opts.customPrompt,
            opts.difficulty,
            opts.title,
            opts.topicId,
            opts.topicName,
            opts.difficulty,
            opts.includeExplanations,
          );
          await loadSets();
          setSetSidebarOpen(false);
          setMaterialForGen(null);
          setAiGenMode(false);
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
      <NotionFlashcardSidebar
        isOpen={notionOpen}
        onClose={() => setNotionOpen(false)}
        onImported={loadSets}
      />
      <ConfirmDialog
        isOpen={Boolean(setToDelete)}
        onClose={() => setSetToDelete(null)}
        onConfirm={confirmDeleteSet}
        message="Are you sure you want to delete this flashcard set?"
        confirmText="Delete Set"
        cancelText="Cancel"
      />
    </div>
  );
}