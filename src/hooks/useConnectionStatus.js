import { useEffect, useState, useCallback, useRef } from 'react';

/**
 * useConnectionStatus
 *
 * Tracks real connectivity to Supabase, not just `navigator.onLine` (which
 * only knows about network presence — it returns true on captive portals,
 * disconnected VPNs, and DNS failures).
 *
 * Heartbeat strategy: plain `fetch` HEAD against the Supabase REST root.
 * Doesn't rely on auth or RLS being healthy — just proves the host is
 * reachable. Failures get logged to console so we can diagnose 'why offline'.
 */
const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY;
const PING_TIMEOUT_MS = 7000;

export function useConnectionStatus() {
  const [status, setStatus] = useState(navigator.onLine ? 'online' : 'offline');
  const [lastSyncedAt, setLastSyncedAt] = useState(Date.now());
  const inFlightRef = useRef(false);

  const ping = useCallback(async () => {
    if (inFlightRef.current) return;
    if (!SUPABASE_URL) {
      // No backend configured — assume offline so the UI is consistent
      // eslint-disable-next-line no-console
      console.warn('[connectionStatus] REACT_APP_SUPABASE_URL is empty — env vars not loaded?');
      setStatus('offline');
      return;
    }
    inFlightRef.current = true;
    setStatus((s) => (s === 'offline' ? 'reconnecting' : s));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), PING_TIMEOUT_MS);
    try {
      // GET the auth settings endpoint — public, returns 200 unauthenticated,
      // so no 401 console noise. Any 2xx = the host is reachable = online.
      const res = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        method: 'GET',
        headers: { apikey: SUPABASE_ANON_KEY || '' },
        signal: controller.signal,
        cache: 'no-store'
      });
      // Even a 404 or 401 here proves we reached Supabase
      if (res.status >= 200 && res.status < 500) {
        setStatus('online');
        setLastSyncedAt(Date.now());
      } else {
        // 5xx — server reachable but unhealthy. Treat as reconnecting.
        // eslint-disable-next-line no-console
        console.warn('[connectionStatus] ping returned 5xx', res.status);
        setStatus('reconnecting');
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn('[connectionStatus] ping failed:', e?.name, e?.message);
      setStatus('offline');
    } finally {
      clearTimeout(timeoutId);
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    // React instantly to OS-level network changes
    const onOnline = () => ping();
    const onOffline = () => setStatus('offline');
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    // First ping on mount + heartbeat every 30s
    ping();
    const id = setInterval(ping, 30_000);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      clearInterval(id);
    };
  }, [ping]);

  return {
    status,                 // 'online' | 'reconnecting' | 'offline'
    isOnline: status === 'online',
    lastSyncedAt,
    refresh: ping           // manual retry — for "Reconnect now" button
  };
}

export default useConnectionStatus;
