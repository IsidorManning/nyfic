"use client";
import { use, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import FlashcardStudy from '@/components/quizzes/FlashcardStudy';
import { fetchFlashcards } from '@/lib/utils/flashcardUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export default function FlashcardStudyPage({ params, searchParams }) {
  const { id } = use(params);
  const sp = use(searchParams);
  const router = useRouter();
  const [cards, setCards] = useState([]);
  const [topicId, setTopicId] = useState(null);

  useEffect(() => {
    const load = async () => {
      const { data } = await fetchFlashcards(id);
      let selected = data || [];
      const filterType = sp?.filterType;
      const filterText = sp?.filterText?.toLowerCase();
      if (filterType && filterText) {
        selected = selected.filter((c) => c[filterType].toLowerCase().includes(filterText));
      }
      if (sp?.shuffle === '1') {
        selected = [...selected].sort(() => Math.random() - 0.5);
      }
      const num = parseInt(sp?.num, 10);
      if (!isNaN(num)) {
        selected = selected.slice(0, Math.min(num, selected.length));
      }
      setCards(selected);
      const { data: setData } = await supabase
        .from('flashcard_sets')
        .select('topic_id')
        .eq('id', id)
        .single();
      setTopicId(setData?.topic_id || null);
    };
    load();
  }, [id, sp]);

  if (cards.length === 0) {
    return (
      <div className="p-8 pt-24 text-white bg-black min-h-screen">Loading...</div>
    );
  }

  return (
    <div className="p-8 pt-24 bg-black min-h-screen flex justify-center">
      <FlashcardStudy
        cards={cards}
        topicId={topicId}
        setId={id}
        onFinish={() => router.push('/quizzes')}
      />
    </div>
  );
}