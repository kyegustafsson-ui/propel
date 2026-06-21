import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, hasSupabaseConfig } from '../supabaseClient';

/**
 * AuthContext — single source of truth for the current Supabase session.
 *
 * Wrap the app in <AuthProvider> at the top level. Inside any component,
 * call useAuth() to get:
 *   { user, session, loading, signIn, signUp, signOut, resetPassword }
 *
 * The provider subscribes to Supabase auth state changes so a sign-in in one
 * tab logs you in everywhere instantly.
 */

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasSupabaseConfig) {
      // Without credentials we can't auth at all — let the app render so the
      // dev sees the missing-config warning instead of an infinite spinner.
      setLoading(false);
      return;
    }

    // Pull the persisted session on mount (if any)
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session || null);
      setLoading(false);
    });

    // Subscribe to future auth events (sign-in, sign-out, token refresh)
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession || null);
    });

    return () => {
      mounted = false;
      sub?.subscription?.unsubscribe?.();
    };
  }, []);

  const signIn = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    return { data, error };
  };

  const signUp = async (email, password) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // Supabase will send a confirmation email; user clicks the link to verify.
        emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
      }
    });
    return { data, error };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    return { error };
  };

  const resetPassword = async (email) => {
    const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined
    });
    return { data, error };
  };

  const value = {
    session,
    user: session?.user || null,
    loading,
    signIn,
    signUp,
    signOut,
    resetPassword
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
