"use client";
import { useState, useEffect, useCallback } from 'react';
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
import Link from 'next/link';
import { CustomButton } from '@/components/ui';
import useFlashcards from '@/lib/hooks/quizzes/useFlashcards';
import CustomTooltip from '@/components/CustomTooltip';
import { requestEmbeddingUpdate } from '@/lib/embeddingClient';
import { createBrowserSupabase } from '@/lib/supabase/browser';
import NotionFlashcardSidebar from '@/components/notion/NotionFlashcardSidebar';
import NotionFlashcardEditSidebar from '@/components/notion/NotionFlashcardEditSidebar';
import {
  canAddFlashcardSet,
  canAddFlashcardsToSet,
  getFlashcardSetQuota,
} from '@/lib/utils/quota/flashcardQuota';
import { FLASHCARD_SET_LIMITS, CARDS_PER_SET_LIMITS } from '@/lib/utils/constants';
import Notification from '@/components/Notification';
import { useRouter } from 'next/navigation';
import { fetchWithAuth } from '@/lib/utils/apiUtils';

const supabase = createBrowserSupabase();

export default function QuizzesPage() {
  const { user } = useAuth();
  const [materials, setMaterials] = useState([]);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [setSidebarOpen, setSetSidebarOpen] = useState(false);
  const [editingSet, setEditingSet] = useState(null);
  const [materialForGen, setMaterialForGen] = useState(null);
  const [aiGenMode, setAiGenMode] = useState(false);
  const [setToDelete, setSetToDelete] = useState(null);
  const [notionOpen, setNotionOpen] = useState(false);
  const [editingNotion, setEditingNotion] = useState(null);
  const [notionEditOpen, setNotionEditOpen] = useState(false);
  const { sets, quizAttempts, addSet, editSet, removeSet, loadSets, addCard, editCard, removeCard, loadCards } = useFlashcards(user);
  const [flashcardQuota, setFlashcardQuota] = useState(null);
  const router = useRouter();

  const loadMaterials = useCallback(async () => {
    if (!user) return;
    const { data } = await fetchMaterials(user.id);
    setMaterials(data || []);
  }, [user]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  useEffect(() => {
    const fetchQuota = async () => {
      if (!user) return;
      const q = await getFlashcardSetQuota(user.id);
      setFlashcardQuota(q);
    };
    fetchQuota();
  }, [user, sets]);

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

  // Editing handlers split by source to avoid unnecessary fetching
  const handleEditManualSet = async (set) => {
    const { data } = await fetchFlashcards(set.id);
    setEditingSet({ ...set, cards: data || [] });
    setAiGenMode(false);
    setSetSidebarOpen(true);
  };

  const handleEditNotionSet = async (set) => {
    const { data: mapping, error } = await supabase
      .from('notion_mappings')
      .select('*')
      .eq('id', set.notion_mapping_id)
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) {
      console.error('Failed to load Notion mapping', error);
      return;
    }
    if (mapping) {
      setEditingNotion({ ...set, mapping });
      setNotionEditOpen(true);
    }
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

  const showQuotaNotice =
    flashcardQuota &&
    isFinite(flashcardQuota.limit) &&
    flashcardQuota.limit > 0 &&
    flashcardQuota.remaining / flashcardQuota.limit < 0.1;

  return (
    <div className="p-8 pt-24 bg-black min-h-screen">
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-4xl font-bold text-white">Flashcards &amp; Quizzes</h1>
          <p className="text-white/60 text-sm sm:text-base">
            Create and review flashcards while tracking quiz performance to reinforce your learning.
          </p>
        </div>

        {showQuotaNotice && (
          <Notification
            text={`Only ${flashcardQuota?.remaining} flashcard sets left on your plan. Upgrade for more.`}
            openText={false}
            icon='alert'
            onClick={() => router.push('/pricing')}
            upgradeButton={true}
          />
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="p-4 rounded-lg border border-theme bg-black">
            <p className="text-white/60 text-sm">Total Sets</p>
            <p className="text-2xl font-bold text-white">{sets.length}</p>
          </div>
          <div className="p-4 rounded-lg border border-theme bg-black">
            <p className="text-white/60 text-sm">Total Cards</p>
            <p className="text-2xl font-bold text-white">{totalCards}</p>
          </div>
          <div className="p-4 rounded-lg border border-theme bg-black">
            <p className="text-white/60 text-sm">Quiz Attempts</p>
            <p className="text-2xl font-bold text-white">{totalAttempts}</p>
          </div>
          <div className="p-4 rounded-lg border border-theme bg-black">
            <p className="text-white/60 text-sm">Avg Quiz Score</p>
            <p className="text-2xl font-bold text-white">{avgScore}%</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <div className="p-4 rounded-lg border border-theme h-64 bg-black">
            <AverageScoreChart score={avgScore} />
          </div>
          <div className="p-4 rounded-lg border border-theme h-64 bg-black">
            <SetDistributionChart sets={sets} />
          </div>
        </div>
        <div className="space-y-4">
          <div className='flex justify-left items-center gap-2'></div>
          <div className='flex justify-left items-center'>
            <Typography variant="h5" sx={{ color: 'white', fontWeight: 'bold' }}>Flashcard Sets</Typography>

            <CustomTooltip content="Flashcards & Quizzes: New flashcard set">
              <IconButton onClick={() => { setAiGenMode(false); setSetSidebarOpen(true); }} sx={{ color: 'white', '&:hover': { color: '#CEABB1' } }}>
                <IconPlus size={24} />
              </IconButton>
            </CustomTooltip>
            <CustomTooltip content="Generate with AI">
              <IconButton onClick={() => { setAiGenMode(true); setSetSidebarOpen(true); }} sx={{ color: 'white', '&:hover': { color: '#CEABB1' } }}>
                <IconSparkles size={24} />
              </IconButton>
            </CustomTooltip>
            <CustomTooltip content="Import from Notion">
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
                    <CustomButton
                      component={Link}
                      href={`/quizzes/start-menu/${set.id}`}
                      variant="outlined"
                    >
                      Study
                    </CustomButton>
                    <CustomButton
                      onClick={() =>
                        set.type === 'notion'
                          ? handleEditNotionSet(set)
                          : handleEditManualSet(set)
                      }
                      variant="outlined"
                    >
                      Edit
                    </CustomButton>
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

            <CustomTooltip content="Flashcards & Quizzes: Upload material">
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
              const newCards = cards.filter((c) => !c.id);
              const allowed = await canAddFlashcardsToSet(
                user.id,
                id,
                newCards.length - deletedIds.length
              );
              if (!allowed) {
                throw new Error(
                  `Free plan allows up to ${CARDS_PER_SET_LIMITS.free} cards per set.`
                );
              }
              await editSet(id, { title, topic_id, topic_name });
              for (const d of deletedIds) {
                await removeCard(d);
              }
              for (const c of cards) {
                if (c.id) {
                  await editCard(c.id, { question: c.question, answer: c.answer, topic_name });
                } else {
                  await addCard({ set_id: id, question: c.question, answer: c.answer, topic_name });
                }
              }
            } else {
              const setAllowed = await canAddFlashcardSet(user.id);
              if (!setAllowed) {
                throw new Error(
                  `Free plan allows up to ${FLASHCARD_SET_LIMITS.free} flashcard sets.`
                );
              }
              const cardAllowed = await canAddFlashcardsToSet(
                user.id,
                null,
                cards.length
              );
              if (!cardAllowed) {
                throw new Error(
                  `Free plan allows up to ${CARDS_PER_SET_LIMITS.free} cards per set.`
                );
              }
              const { data: newSet } = await addSet({
                title,
                topic_id,
                topic_name,
                type: 'default',
              });
              if (newSet) {
                for (const c of cards) {
                  await addCard({
                    set_id: newSet.id,
                    question: c.question,
                    answer: c.answer,
                    topic_name,
                  });
                }
              }
            }
            await loadSets();
            setSetSidebarOpen(false);
            setEditingSet(null);
          }}
        />
        <NotionFlashcardEditSidebar
          isOpen={notionEditOpen}
          initialSet={editingNotion}
          mapping={editingNotion?.mapping}
          onClose={() => {
            setNotionEditOpen(false);
            setEditingNotion(null);
          }}
          onSaved={async ({ id, title, topic_id, topic_name }) => {
            await editSet(id, { title, topic_id, topic_name });
            await loadSets();
          }}
          onResynced={async ({ mappingId, databaseId, title, topic_id }) => {
            const fetchRes = await fetchWithAuth('/api/notion/fetch', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ database_id: databaseId, mapping_id: mappingId }),
            });
            const fetchJson = await fetchRes.json();
            if (!fetchRes.ok) throw new Error(fetchJson.error || 'Fetch failed');
            const createRes = await fetchWithAuth('/api/notion/create-flashcards', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                cards: fetchJson.cards,
                mapping_id: mappingId,
                sync_cursor: fetchJson.sync_cursor,
                topic_id,
                set_title: title,
              }),
            });
            const createJson = await createRes.json();
            if (!createRes.ok) throw new Error(createJson.error || 'Import failed');
            await loadSets();
            return createJson.count || 0;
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
    </div>
  );
}
