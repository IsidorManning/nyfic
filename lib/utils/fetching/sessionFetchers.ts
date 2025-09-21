import { validateTopicId } from '../sessionUtils';
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

export interface SessionQueryOptions {
  startDate?: Date;
  endDate?: Date;
  topicId?: string | number;
  pomodoroOnly?: boolean;
  columns?: string;
  limit?: number;
  offset?: number;
}

export const buildSessionQuery = (
  userId: string,
  { startDate, endDate, topicId, pomodoroOnly, columns = '*' }: SessionQueryOptions = {},
  client = supabase
) => {
  let query = client.from('study_sessions').select(columns).eq('user_id', userId);
  if (startDate) query = query.gte('start_time', startDate.toISOString());
  if (endDate) query = query.lte('start_time', endDate.toISOString());
  const validTopicId = validateTopicId(topicId);
  if (validTopicId) query = query.eq('topic_id', validTopicId);
  if (pomodoroOnly) query = query.eq('pomodoro', true);
  return query;
};

export const executeCountQuery = async (query: any) => {
  const { count, error } = await query.select('*', { count: 'exact', head: true });
  if (error) {
    console.error('Error executing count query:', error);
    return 0;
  }
  return count || 0;
};

export const fetchStudySessions = async (
  userId: string,
  options: SessionQueryOptions = {},
  client = supabase
) => {
  if (!userId) return [];
  const query = buildSessionQuery(userId, options, client);
  const { data, error } = await query;
  if (error) {
    console.error('Error fetching study sessions:', error);
    return [];
  }
  return data || [];
};

export const fetchSessionHistory = async (
  userId: string,
  options: SessionQueryOptions = {},
  client = supabase
) => {
  if (!userId) return [];
  const { limit, offset } = options;
  let query = buildSessionQuery(userId, options, client);
  if (limit !== undefined) {
    const from = offset || 0;
    query = query.range(from, from + limit - 1);
  }
  query = query.order('start_time', { ascending: false });
  const { data, error } = await query;
  if (error) {
    console.error('Error fetching session history:', error);
    return [];
  }
  return data || [];
};