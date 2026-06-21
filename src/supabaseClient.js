import { createClient } from '@supabase/supabase-js';

/**
 * Supabase client — single shared instance for the whole app.
 *
 * Credentials come from .env.local (gitignored). CRA inlines REACT_APP_* env
 * vars at build time, so this works for both the web bundle and the Electron
 * renderer (which loads the same bundle).
 *
 * The `anon` (publishable) key is safe to ship client-side because Row Level
 * Security on every table forces `auth.uid() = user_id` — no user can read
 * another user's data even with this key in hand.
 */

const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  // Surfaces clearly in dev console; never silently fail to a broken state.
  // eslint-disable-next-line no-console
  console.warn(
    '[supabase] Missing REACT_APP_SUPABASE_URL or REACT_APP_SUPABASE_ANON_KEY. ' +
      'Auth and cloud sync will not work. Check .env.local.'
  );
}

export const supabase = createClient(SUPABASE_URL || '', SUPABASE_ANON_KEY || '', {
  auth: {
    // Persist session in localStorage so refresh keeps the user logged in
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    // Use 'pkce' flow — more secure for SPAs and the default for new projects
    flowType: 'pkce'
  }
});

export const hasSupabaseConfig = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
