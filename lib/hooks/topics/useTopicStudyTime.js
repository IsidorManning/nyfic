import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export const useTopicStudyTime = (topicId) => {
  const { user } = useAuth();
  const [totalStudyTime, setTotalStudyTime] = useState(0);

  useEffect(() => {
    const fetchStudyTime = async () => {
      if (!user || !topicId) return;
      try {
        const { data, error } = await supabase
          .from('study_sessions')
          .select('total_seconds')
          .eq('user_id', user.id)
          .eq('topic_id', topicId);
        if (error) throw error;
        const totalSeconds = data.reduce(
          (sum, session) => sum + (session.total_seconds || 0),
          0
        );
        setTotalStudyTime(totalSeconds);
      } catch (err) {
        console.error('Error fetching study time:', err);
      }
    };
    fetchStudyTime();
  }, [user, topicId]);

  return totalStudyTime;
};

export default useTopicStudyTime;
