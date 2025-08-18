/**
 * AuthContext.js
 * This file manages the authentication state and provides authentication-related functions
 * throughout the application. It uses Supabase for authentication and handles:
 * - User sign up with email verification
 * - User sign in
 * - User sign out
 * - Session management
 * - Auth state changes
 */

"use client"
import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { useRouter } from 'next/navigation';

const AuthContext = createContext({});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const ensureUserTimezone = async (userId) => {
    if (!userId) return;
    try {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      const { data, error } = await supabase
        .from('user_settings')
        .select('timezone')
        .eq('user_id', userId)
        .maybeSingle();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching user timezone:', error);
        return;
      }

      if (!data) {
        const { error: insertError } = await supabase
          .from('user_settings')
          .insert({ user_id: userId, timezone: browserTz });
        if (insertError) {
          console.error('Error inserting user timezone:', insertError);
        } else if (typeof window !== 'undefined') {
          localStorage.setItem('timezone', browserTz);
        }
        return;
      }

      if (!data.timezone) {
        const { error: upsertError } = await supabase
          .from('user_settings')
          .upsert({ user_id: userId, timezone: browserTz }, { onConflict: 'user_id', ignoreDuplicates: false });
        if (upsertError) {
          console.error('Error upserting user timezone:', upsertError);
        } else if (typeof window !== 'undefined') {
          localStorage.setItem('timezone', browserTz);
        }
      } else if (typeof window !== 'undefined') {
        localStorage.setItem('timezone', data.timezone);
      }
    } catch (e) {
      console.error('ensureUserTimezone unexpected error:', e);
    }
  };

  useEffect(() => {
    // Get initial session
    const initializeAuth = async () => {
      try {
        const { data: { session: initialSession } } = await supabase.auth.getSession();
        if (initialSession) {
          setSession(initialSession);
          setUser(initialSession.user);
          if (!initialSession.user.user_metadata?.username && initialSession.user.email) {
            const name = initialSession.user.email.split('@')[0];
            await supabase.auth.updateUser({ data: { username: name, full_name: name } });
          }
          await ensureUserTimezone(initialSession.user.id);
        }
      } catch (error) {
        console.error('Error getting initial session:', error);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (newSession) {
        setSession(newSession);
        setUser(newSession.user);
        if (event === 'SIGNED_IN' && !newSession.user.user_metadata?.username && newSession.user.email) {
          const name = newSession.user.email.split('@')[0];
          await supabase.auth.updateUser({ data: { username: name, full_name: name } });
        }
        await ensureUserTimezone(newSession.user.id);
      } else {
        setSession(null);
        setUser(null);
      }
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async ({ email, password, username }) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          // emailRedirectTo specifies where Supabase should redirect after email verification
          // This URL must match the callback route in app/auth/callback/route.js
          // The callback route will exchange the verification code for a session
          // and redirect the user to the dashboard
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            username: username,
            full_name: username // This will be used as the display name
          }
        }
      });
      if (error) throw error;

      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const signIn = async ({ email, password }) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  };

  const signOut = async () => {
    try {
      const token = session?.access_token;
      if (token) {
        await fetch('/api/ai-chat/cache', {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
      setSession(null);
      router.push('/');
    } catch (error) {
      console.error('Error signing out:', error.message);
    }
  };

  const value = {
    user,
    session,
    loading,
    signUp,
    signIn,
    signOut,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}; 