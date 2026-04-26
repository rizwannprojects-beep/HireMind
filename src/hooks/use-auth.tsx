import { useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import {
  ensureProfile,
  fetchProfile,
  signOut as performSignOut,
  type Profile,
} from "@/services/auth";
import { AuthContext, type AuthContextValue } from "./auth-context";

async function resolveProfile(user: User): Promise<Profile | null> {
  try {
    await ensureProfile(user);
    return await fetchProfile(user.id);
  } catch (error) {
    console.error("[auth] Failed to resolve profile", error);
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const activeRef = useRef(true);
  const lastUserIdRef = useRef<string | null>(null);

  // Defer profile loading off the auth callback (avoids deadlocks with the
  // Supabase client when calling other Supabase APIs from within the listener).
  const loadProfileDeferred = useCallback((user: User) => {
    setTimeout(async () => {
      if (!activeRef.current) return;
      const nextProfile = await resolveProfile(user);
      if (!activeRef.current) return;
      // Only commit if the user we resolved is still the active one.
      if (lastUserIdRef.current === user.id) {
        setProfile(nextProfile);
      }
    }, 0);
  }, []);

  useEffect(() => {
    activeRef.current = true;

    // 1) Set up the listener FIRST so we never miss an event.
    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!activeRef.current) return;
      console.debug("[auth] event:", event, "user:", nextSession?.user?.id ?? null);
      setSession(nextSession);

      const nextUserId = nextSession?.user?.id ?? null;
      if (nextUserId !== lastUserIdRef.current) {
        lastUserIdRef.current = nextUserId;
        if (nextSession?.user) {
          loadProfileDeferred(nextSession.user);
        } else {
          setProfile(null);
        }
      }
    });

    // 2) Then hydrate from storage. Single source of truth for `loading`.
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!activeRef.current) return;
        if (error) console.error("[auth] getSession error", error);
        const currentSession = data.session ?? null;
        setSession(currentSession);
        const uid = currentSession?.user?.id ?? null;
        lastUserIdRef.current = uid;
        if (currentSession?.user) {
          loadProfileDeferred(currentSession.user);
        }
      })
      .catch((err) => console.error("[auth] getSession threw", err))
      .finally(() => {
        if (activeRef.current) setLoading(false);
      });

    return () => {
      activeRef.current = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfileDeferred]);

  const refreshProfile = useCallback(async () => {
    if (!session?.user) return;
    const next = await resolveProfile(session.user);
    if (activeRef.current) setProfile(next);
  }, [session]);

  const signOut = useCallback(async () => {
    try {
      await performSignOut();
    } catch (err) {
      console.error("[auth] signOut error", err);
    } finally {
      // Force-clear local state even if the network call fails.
      setProfile(null);
      setSession(null);
      lastUserIdRef.current = null;
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile,
      loading,
      refreshProfile,
      signOut,
    }),
    [loading, profile, refreshProfile, session, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
