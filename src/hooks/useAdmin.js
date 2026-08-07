import { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

/**
 * useAdmin — reads `profiles.is_admin` for the current user and returns the
 * flag. Cached for the session; refetches when the auth user changes.
 *
 * Returns: { isAdmin, isLocked, loading, profile }
 */
export function useAdmin(user) {
  const [state, setState] = useState({ isAdmin: false, isLocked: false, loading: true, profile: null });

  useEffect(() => {
    if (!user) {
      setState({ isAdmin: false, isLocked: false, loading: false, profile: null });
      return;
    }
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, email, is_admin, is_locked, locked_reason')
        .eq('user_id', user.id)
        .maybeSingle();
      if (cancelled) return;
      if (error) {
        // eslint-disable-next-line no-console
        console.warn('[useAdmin] failed to load profile:', error.message);
        setState({ isAdmin: false, isLocked: false, loading: false, profile: null });
        return;
      }
      setState({
        isAdmin: !!data?.is_admin,
        isLocked: !!data?.is_locked,
        loading: false,
        profile: data || null
      });
    })();
    return () => { cancelled = true; };
  }, [user]);

  return state;
}

export default useAdmin;
