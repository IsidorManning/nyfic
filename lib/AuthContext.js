"use client";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from '@/lib/supabase/browser';

const supabase = createBrowserSupabase();

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);          // stays stable across focus
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const lastUserIdRef = useRef(null);

  const ensureUserTimezone = async (userId) => {
    if (!userId || typeof window === 'undefined') return;
    try {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const storedTz = localStorage.getItem('timezone');
      if (storedTz === browserTz) return;

      const { data, error } = await supabase
        .from('user_settings')
        .select('timezone')
        .eq('user_id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching user timezone:', error);
        return;
      }

      const dbTz = data?.timezone;
      if (!dbTz) {
        const { error: upsertError } = await supabase
          .from('user_settings')
          .upsert({ user_id: userId, timezone: browserTz }, { onConflict: 'user_id', ignoreDuplicates: false });
        if (upsertError) {
          console.error('Error upserting user timezone:', upsertError);
        } else {
          localStorage.setItem('timezone', browserTz);
          return;
        }

        localStorage.setItem('timezone', dbTz);
        if (dbTz !== browserTz) {
          const confirmed = window.confirm(`Your timezone appears to have changed from ${dbTz} to ${browserTz}. Update?`);
          if (confirmed) {
            const { error: updateError } = await supabase
              .from('user_settings')
              .update({ timezone: browserTz })
              .eq('user_id', userId);
            if (updateError) {
              console.error('Error updating user timezone:', updateError);
            } else {
              localStorage.setItem('timezone', browserTz);
            }
          }
        }
      }
    } catch (e) {
      console.error('ensureUserTimezone unexpected error:', e);
    }
  };

  useEffect(() => {
    let unsubscribed = false;

    const init = async () => {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (unsubscribed) return;

        if (initialSession) {
          setSession(initialSession);
          setUser(initialSession.user);
          lastUserIdRef.current = initialSession.user.id;

          // Minimal profile bootstrap
          if (!initialSession.user.user_metadata?.username && initialSession.user.email) {
            const name = initialSession.user.email.split("@")[0];
            await supabase.auth.updateUser({ data: { username: name, full_name: name } });
          }
          ensureUserTimezone(initialSession.user.id);
        } else {
          // No session; keep user null but don't oscillate later
          setSession(null);
          setUser(null);
          lastUserIdRef.current = null;
        }
      } catch (err) {
        console.error("Error getting initial session:", err);
      } finally {
        if (!unsubscribed) setLoading(false);
      }
    };

    init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      // 
      if (event === "SIGNED_OUT") {
        setSession(null);
        setUser(null);
        lastUserIdRef.current = null;
        setLoading(false);
        return;
      }

      // Ignore transient events that don't include a session (INITIAL_SESSION, TOKEN_REFRESHED, etc.)
      if (!newSession) return;

      // Update only if something actually changed
      const newUser = newSession.user;
      const prevId = lastUserIdRef.current;

      setSession((prev) => (prev?.access_token === newSession.access_token ? prev : newSession));
      if (prevId !== newUser.id) {
        setUser(newUser);
        lastUserIdRef.current = newUser.id;

        // One-time per user id
        if (!newUser.user_metadata?.username && newUser.email) {
          const name = newUser.email.split("@")[0];
          await supabase.auth.updateUser({ data: { username: name, full_name: name } });
        }
        ensureUserTimezone(newSession.user.id);
      } else {
        // Same user; keep object stable if possible to reduce downstream effects
        setUser((prev) => prev ?? newUser);
      }

      setLoading(false);
    });

    return () => {
      unsubscribed = true;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = useCallback(async ({ email, password, username }) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: { username, full_name: username },
        },
      });
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }, []);

  const signIn = useCallback(async ({ email, password }) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      const token = session?.access_token;
      if (token) {
        await fetch("/api/ai-chat/cache", { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      }
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      setSession(null);
      lastUserIdRef.current = null;
      router.push("/");
    } catch (error) {
      console.error("Error signing out:", error?.message || error);
    }
  }, [session, router]);

  const value = useMemo(
    () => ({ user, session, loading, signUp, signIn, signOut }),
    [user, session, loading, signUp, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};
