"use client";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/browser";
import type { User, Session } from "@supabase/supabase-js";

const supabase = createBrowserSupabase();

/** Narrow params for the auth actions you expose */
type SignUpParams = { email: string; password: string; username: string };
type SignInParams = { email: string; password: string };

/** What consumers of useAuth() will see */
export type AuthContextValue = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (args: SignUpParams) => Promise<{ data: { user: User | null; session: Session | null } | null; error: unknown | null }>;
  signIn: (args: SignInParams) => Promise<{ data: { user: User | null; session: Session | null } | null; error: unknown | null }>;
  signOut: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const lastUserIdRef = useRef<string | null>(null);

  const provisionDefaults = async (userId: string | null) => {
    if (!userId) return;
    try {
      await supabase
        .from("user_roles")
        .upsert({ user_id: userId, role: "user" }, { onConflict: "user_id" });
    } catch (e) {
      console.error("Error upserting user role:", e);
    }
    try {
      await supabase
        .from("subscriptions")
        .upsert({ user_id: userId, plan: "free" }, { onConflict: "user_id" });
    } catch (e) {
      console.error("Error upserting subscription:", e);
    }
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      await supabase
        .from("user_settings")
        .upsert(
          {
            user_id: userId,
            theme_preference: "dark",
            ai_data_consent: false,
            timezone: tz,
            badges: [],
            quick_start_autostart: true,
          },
          { onConflict: "user_id" },
        );
    } catch (e) {
      console.error("Error upserting user settings:", e);
    }
  };

  const ensureUserTimezone = async (userId: string | null) => {
    if (!userId || typeof window === "undefined") return;
    try {
      const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const storedTz = localStorage.getItem("timezone");
      if (storedTz === browserTz) return;

      const { data, error } = await supabase
        .from("user_settings")
        .select("timezone")
        .eq("user_id", userId)
        .maybeSingle();

      if (error && (error as any).code !== "PGRST116") {
        console.error("Error fetching user timezone:", error);
        return;
      }

      const dbTz = data?.timezone as string | undefined;

      if (!dbTz) {
        const { error: upsertError } = await supabase
          .from("user_settings")
          .upsert(
            { user_id: userId, timezone: browserTz, quick_start_autostart: true },
            { onConflict: "user_id", ignoreDuplicates: false },
          );

        if (upsertError) {
          console.error("Error upserting user timezone:", upsertError);
        } else {
          localStorage.setItem("timezone", browserTz);
        }
        return;
      }

      localStorage.setItem("timezone", dbTz);
      if (dbTz !== browserTz) {
        const confirmed = window.confirm(
          `Your timezone appears to have changed from ${dbTz} to ${browserTz}. Update?`,
        );
        if (confirmed) {
          const { error: updateError } = await supabase
            .from("user_settings")
            .update({ timezone: browserTz })
            .eq("user_id", userId);
          if (updateError) console.error("Error updating user timezone:", updateError);
          else localStorage.setItem("timezone", browserTz);
        }
      }
    } catch (e) {
      console.error("ensureUserTimezone unexpected error:", e);
    }
  };

  useEffect(() => {
    let unsubscribed = false;

    const init = async () => {
      try {
        const {
          data: { session: initialSession },
        } = await supabase.auth.getSession();
        if (unsubscribed) return;

        if (initialSession) {
          setSession(initialSession);
          setUser(initialSession.user);
          lastUserIdRef.current = initialSession.user.id;

          if (!initialSession.user.user_metadata?.username && initialSession.user.email) {
            const name = initialSession.user.email.split("@")[0]!;
            await supabase.auth.updateUser({ data: { username: name, full_name: name } });
          }
          ensureUserTimezone(initialSession.user.id);
          await provisionDefaults(initialSession.user.id);
        } else {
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

    void init();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (event === "SIGNED_OUT") {
        setSession(null);
        setUser(null);
        lastUserIdRef.current = null;
        setLoading(false);
        return;
      }

      if (!newSession) return;

      const newUser = newSession.user;
      const prevId = lastUserIdRef.current;

      setSession((prev) => (prev?.access_token === newSession.access_token ? prev : newSession));

      if (prevId !== newUser.id) {
        setUser(newUser);
        lastUserIdRef.current = newUser.id;

        if (!newUser.user_metadata?.username && newUser.email) {
          const name = newUser.email.split("@")[0]!;
          await supabase.auth.updateUser({ data: { username: name, full_name: name } });
        }
        ensureUserTimezone(newSession.user.id);
        await provisionDefaults(newSession.user.id);
      } else {
        setUser((prev) => prev ?? newUser);
      }

      setLoading(false);
    });

    return () => {
      unsubscribed = true;
      subscription.unsubscribe();
    };
  }, []);

  const signUp: AuthContextValue["signUp"] = useCallback(async ({ email, password, username }) => {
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
      // data matches { user, session } shape in supabase-js
      return { data: data as any, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }, []);

  const signIn: AuthContextValue["signIn"] = useCallback(async ({ email, password }) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return { data: data as any, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }, []);

  const signOut: AuthContextValue["signOut"] = useCallback(async () => {
    try {
      const token = session?.access_token;
      if (token) {
        await fetch("/api/ai-chat/cache", { method: "DELETE", headers: { Authorization: `Bearer ${token}` } });
      }
      const { error } = await supabase.auth.signOut({ scope: "global" });
      if (error) throw error;
      setUser(null);
      setSession(null);
      lastUserIdRef.current = null;
      router.replace("/?signedOut=1");
    } catch (error) {
      console.error("Error signing out:", (error as any)?.message || error);
    }
  }, [session, router]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, session, loading, signUp, signIn, signOut }),
    [user, session, loading, signUp, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};
