export const fetchWithAuth = async (url, options = {}) => {
  const { supabase } = await import('@/lib/supabaseClient');
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const token = session?.access_token;
  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${token}`,
  };
  return fetch(url, { ...options, headers });
};
