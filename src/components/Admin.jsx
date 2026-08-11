import React, { useEffect, useState, useCallback } from 'react';
import Icon from './Icon';
import { Users, ChartBar, Lock, LockOpen, Sparkle, Plus, Trash, ShieldCheck, Bug } from 'phosphor-react';
import { supabase } from '../supabaseClient';

/**
 * Admin — control panel for admins (sidebar tab visible only when
 * profiles.is_admin = true). Sub-sections:
 *   1. Aggregate stats (users, trades, signups last 7d)
 *   2. Users list (email, signup date, lock toggle)
 *   3. Suggested patterns (curated starter list — CRUD)
 *   4. Feedback (bug reports + feedback submitted from Settings → Help)
 *
 * RLS handles the access control — non-admins would see empty queries
 * even if they bypassed the UI gate.
 */
function Admin() {
  const [tab, setTab] = useState('stats');
  return (
    <div style={{ padding: '0 0 40px' }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <Icon as={ShieldCheck} size={22} style={{ color: 'var(--accent-primary)' }} />
        <h2 style={{ color: 'var(--text-primary)', fontSize: '18px', fontWeight: 500, margin: 0 }}>Admin</h2>
        <span style={{ fontSize: '11px', padding: '3px 8px', borderRadius: '999px', background: 'rgba(96,136,251,0.12)', color: 'var(--accent-primary)', fontWeight: 500, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
          Internal
        </span>
      </header>

      <nav style={{ display: 'flex', gap: '4px', borderBottom: '1px solid var(--border-color)', marginBottom: '24px' }}>
        {[
          { id: 'stats', label: 'Stats', icon: ChartBar },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'feedback', label: 'Feedback', icon: Bug },
          { id: 'patterns', label: 'Suggested patterns', icon: Sparkle }
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              padding: '10px 16px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              fontSize: '13px',
              color: tab === t.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              fontWeight: tab === t.id ? 600 : 500,
              borderBottom: tab === t.id ? '2px solid var(--accent-primary)' : '2px solid transparent',
              fontFamily: 'inherit',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <Icon as={t.icon} size={14} /> {t.label}
          </button>
        ))}
      </nav>

      {tab === 'stats' && <StatsTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'feedback' && <FeedbackTab />}
      {tab === 'patterns' && <SuggestionsTab table="suggested_patterns" label="suggested pattern" />}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Stats — aggregate counts across all users
// ----------------------------------------------------------------------------
function StatsTab() {
  const [counts, setCounts] = useState({ users: '-', trades: '-', admins: '-', locked: '-' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [profiles, trades] = await Promise.all([
          supabase.from('profiles').select('is_admin, is_locked', { count: 'exact' }),
          supabase.from('trades').select('id', { count: 'exact', head: true })
        ]);
        const profileRows = profiles.data || [];
        setCounts({
          users: profileRows.length,
          admins: profileRows.filter((p) => p.is_admin).length,
          locked: profileRows.filter((p) => p.is_locked).length,
          trades: trades.count ?? 0
        });
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('[admin/stats] load failed:', e?.message || e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
      <StatCard label="Total users" value={counts.users} loading={loading} />
      <StatCard label="Admins" value={counts.admins} loading={loading} />
      <StatCard label="Locked accounts" value={counts.locked} loading={loading} />
      <StatCard label="Total trades logged" value={counts.trades} loading={loading} />
    </div>
  );
}

function StatCard({ label, value, loading }) {
  return (
    <div style={{ background: 'var(--surface-card)', border: '1px solid var(--surface-border)', borderRadius: '12px', padding: '16px 18px' }}>
      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 500, marginBottom: '6px' }}>{label}</div>
      <div style={{ fontSize: '26px', fontWeight: 500, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)' }}>
        {loading ? '...' : value}
      </div>
    </div>
  );
}

// ----------------------------------------------------------------------------
// Users — list with lock/unlock action
// ----------------------------------------------------------------------------
function UsersTab() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('user_id, email, is_admin, is_locked, locked_reason, created_at')
      .order('created_at', { ascending: false });
    if (error) {
      // eslint-disable-next-line no-console
      console.warn('[admin/users] load failed:', error.message);
    }
    setRows(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleLock = async (row) => {
    const reason = !row.is_locked
      ? window.prompt(`Reason for locking ${row.email}? (shown to the user)`, 'Account suspended.')
      : null;
    if (!row.is_locked && !reason) return;
    const { error } = await supabase
      .from('profiles')
      .update({
        is_locked: !row.is_locked,
        locked_reason: !row.is_locked ? reason : null,
        locked_at: !row.is_locked ? new Date().toISOString() : null
      })
      .eq('user_id', row.user_id);
    if (error) {
      window.alert('Failed: ' + error.message);
      return;
    }
    load();
  };

  const filtered = rows.filter((r) => !query || (r.email || '').toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <input
        type="text"
        placeholder="Search by email..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        style={{ width: '100%', maxWidth: '320px', padding: '8px 12px', marginBottom: '14px', background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '13px', fontFamily: 'inherit' }}
      />
      <div style={{ background: 'var(--surface-card)', border: '1px solid var(--surface-border)', borderRadius: '12px', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', textAlign: 'left' }}>
              <th style={th}>Email</th>
              <th style={th}>Joined</th>
              <th style={th}>Role</th>
              <th style={th}>Status</th>
              <th style={{ ...th, textAlign: 'right' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ ...td, color: 'var(--text-secondary)' }}>Loading...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} style={{ ...td, color: 'var(--text-secondary)' }}>No users found.</td></tr>
            ) : filtered.map((r) => (
              <tr key={r.user_id} style={{ borderTop: '1px solid var(--border-color)' }}>
                <td style={td}>{r.email}</td>
                <td style={td}>{r.created_at ? new Date(r.created_at).toLocaleDateString() : '-'}</td>
                <td style={td}>{r.is_admin ? <Pill>Admin</Pill> : <span style={{ color: 'var(--text-tertiary)' }}>-</span>}</td>
                <td style={td}>{r.is_locked ? <Pill kind="danger">Locked</Pill> : <Pill kind="success">Active</Pill>}</td>
                <td style={{ ...td, textAlign: 'right' }}>
                  <button onClick={() => toggleLock(r)} style={btnSmall(r.is_locked ? 'success' : 'danger')}>
                    <Icon as={r.is_locked ? LockOpen : Lock} size={12} /> {r.is_locked ? 'Unlock' : 'Lock'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

// ----------------------------------------------------------------------------
// Suggestions — CRUD for suggested_patterns / suggested_rules
// ----------------------------------------------------------------------------
function SuggestionsTab({ table, label }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from(table).select('*').order('display_order', { ascending: true }).order('id', { ascending: true });
    setItems(data || []);
    setLoading(false);
  }, [table]);

  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!name.trim()) return;
    const { error } = await supabase.from(table).insert({ name: name.trim(), description: description.trim() || null });
    if (error) return window.alert('Failed: ' + error.message);
    setName(''); setDescription(''); load();
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    const { error } = await supabase.from(table).delete().eq('id', id);
    if (error) return window.alert('Failed: ' + error.message);
    load();
  };

  return (
    <>
      {/* Add form */}
      <div style={{ background: 'var(--surface-card)', border: '1px solid var(--surface-border)', borderRadius: '12px', padding: '16px', marginBottom: '16px' }}>
        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 500, marginBottom: '12px' }}>Add new {label}</div>
        <input
          type="text"
          placeholder="Name (e.g. FVG Sweep CISD)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          style={{ width: '100%', padding: '8px 12px', marginBottom: '8px', background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '13px', fontFamily: 'inherit' }}
        />
        <textarea
          placeholder="Description (optional)"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ width: '100%', padding: '8px 12px', marginBottom: '8px', background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '13px', fontFamily: 'inherit', resize: 'vertical' }}
        />
        <button onClick={add} disabled={!name.trim()} style={{ ...btnSmall('primary'), padding: '8px 14px' }}>
          <Icon as={Plus} size={12} /> Add
        </button>
      </div>

      {/* List */}
      <div style={{ background: 'var(--surface-card)', border: '1px solid var(--surface-border)', borderRadius: '12px', overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '13px' }}>Loading...</div>
        ) : items.length === 0 ? (
          <div style={{ padding: '20px', color: 'var(--text-secondary)', fontSize: '13px', textAlign: 'center' }}>No {label}s yet. Add the first one above.</div>
        ) : items.map((it) => (
          <div key={it.id} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', padding: '14px 16px', borderTop: '1px solid var(--border-color)' }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>{it.name}</div>
              {it.description && <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>{it.description}</div>}
            </div>
            <button onClick={() => remove(it.id)} style={btnSmall('danger')}>
              <Icon as={Trash} size={12} /> Delete
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

// ----------------------------------------------------------------------------
// Feedback — list + triage bug reports / feedback / ideas from users
// ----------------------------------------------------------------------------
function FeedbackTab() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('open'); // 'all' | 'open' | 'triaged' | 'closed'

  const load = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('feedback')
      .select('id, type, title, body, email, app_version, platform, status, admin_notes, created_at')
      .order('created_at', { ascending: false });
    if (error) {
      // eslint-disable-next-line no-console
      console.warn('[admin/feedback] load failed:', error.message);
    }
    setRows(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const setStatus = async (id, next) => {
    const { error } = await supabase.from('feedback').update({ status: next, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) {
      window.alert('Failed: ' + error.message);
      return;
    }
    load();
  };

  const saveNotes = async (id, notes) => {
    const { error } = await supabase
      .from('feedback')
      .update({ admin_notes: notes.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) {
      window.alert('Failed: ' + error.message);
      return false;
    }
    load();
    return true;
  };

  const counts = {
    all: rows.length,
    open: rows.filter((r) => r.status === 'open').length,
    triaged: rows.filter((r) => r.status === 'triaged').length,
    closed: rows.filter((r) => r.status === 'closed').length
  };

  const filtered = filter === 'all' ? rows : rows.filter((r) => r.status === filter);

  return (
    <>
      {/* Status filter chips */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '14px', flexWrap: 'wrap' }}>
        {[
          { id: 'open', label: 'Open' },
          { id: 'triaged', label: 'Triaged' },
          { id: 'closed', label: 'Closed' },
          { id: 'all', label: 'All' }
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFilter(f.id)}
            style={{
              padding: '6px 12px',
              background: filter === f.id ? 'var(--accent-primary)' : 'var(--bg-tertiary)',
              color: filter === f.id ? '#ffffff' : 'var(--text-secondary)',
              border: '1px solid ' + (filter === f.id ? 'var(--accent-primary)' : 'var(--border-color)'),
              borderRadius: '999px',
              fontSize: '12px',
              fontWeight: 500,
              fontFamily: 'inherit',
              cursor: 'pointer'
            }}
          >
            {f.label} <span style={{ opacity: 0.7, marginLeft: '4px' }}>{counts[f.id]}</span>
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {loading ? (
          <div style={{ padding: '16px', color: 'var(--text-secondary)', fontSize: '13px' }}>Loading...</div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '20px', color: 'var(--text-secondary)', fontSize: '13px', textAlign: 'center', border: '1px dashed var(--border-color)', borderRadius: '12px' }}>
            No {filter === 'all' ? '' : filter} feedback yet.
          </div>
        ) : filtered.map((r) => (
          <FeedbackRow key={r.id} row={r} onStatus={setStatus} onSaveNotes={saveNotes} />
        ))}
      </div>
    </>
  );
}

function FeedbackRow({ row, onStatus, onSaveNotes }) {
  const [expanded, setExpanded] = useState(false);
  const [noteDraft, setNoteDraft] = useState(row.admin_notes || '');
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const typeKind = row.type === 'bug' ? 'danger' : row.type === 'idea' ? 'primary' : 'success';
  const statusKind = row.status === 'open' ? 'danger' : row.status === 'triaged' ? 'primary' : 'success';
  const bodyLong = (row.body || '').length > 240;
  const bodyPreview = bodyLong && !expanded ? row.body.slice(0, 240) + '...' : row.body;
  const noteDirty = (noteDraft || '') !== (row.admin_notes || '');

  const handleSaveNote = async () => {
    setSavingNote(true);
    setNoteSaved(false);
    const ok = await onSaveNotes(row.id, noteDraft);
    setSavingNote(false);
    if (ok) {
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 2500);
    }
  };

  return (
    <div style={{ background: 'var(--surface-card)', border: '1px solid var(--surface-border)', borderRadius: '12px', padding: '14px 16px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '6px' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
            <Pill kind={typeKind}>{row.type}</Pill>
            <Pill kind={statusKind}>{row.status}</Pill>
            <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
              {row.created_at ? new Date(row.created_at).toLocaleString() : '-'}
            </span>
          </div>
          <div style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', lineHeight: 1.35 }}>
            {row.title}
          </div>
          <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '3px' }}>
            {row.email || 'unknown'} - v{row.app_version || '?'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
          {row.status !== 'triaged' && row.status !== 'closed' && (
            <button onClick={() => onStatus(row.id, 'triaged')} style={btnSmall('primary')}>Triage</button>
          )}
          {row.status !== 'closed' && (
            <button onClick={() => onStatus(row.id, 'closed')} style={btnSmall('success')}>Close</button>
          )}
          {row.status === 'closed' && (
            <button onClick={() => onStatus(row.id, 'open')} style={btnSmall('danger')}>Reopen</button>
          )}
        </div>
      </div>

      {row.body && (
        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.55, marginTop: '8px', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
          {bodyPreview}
          {bodyLong && (
            <button
              onClick={() => setExpanded((v) => !v)}
              style={{ marginLeft: '6px', background: 'none', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', fontSize: '12px', fontWeight: 500, padding: 0, fontFamily: 'inherit' }}
            >
              {expanded ? 'Show less' : 'Show more'}
            </button>
          )}
        </div>
      )}

      {/* Admin notes — private, only visible to admins */}
      <details
        open={Boolean(row.admin_notes)}
        style={{ marginTop: '10px', borderTop: '1px solid var(--border-color)', paddingTop: '10px' }}
      >
        <summary style={{ cursor: 'pointer', fontSize: '11px', color: 'var(--text-tertiary)', userSelect: 'none', fontWeight: 500, letterSpacing: '0.3px', textTransform: 'uppercase' }}>
          {row.admin_notes ? 'Admin notes (saved)' : 'Admin notes'}
        </summary>
        <div style={{ marginTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <textarea
            value={noteDraft}
            onChange={(e) => setNoteDraft(e.target.value)}
            placeholder="Private notes (not visible to the user). Repro steps, ticket #, decision, etc."
            rows={2}
            style={{ width: '100%', padding: '8px 10px', background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '12px', fontFamily: 'inherit', resize: 'vertical', lineHeight: '1.5' }}
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              onClick={handleSaveNote}
              disabled={!noteDirty || savingNote}
              style={{
                ...btnSmall('primary'),
                opacity: !noteDirty || savingNote ? 0.5 : 1,
                cursor: !noteDirty || savingNote ? 'not-allowed' : 'pointer'
              }}
            >
              {savingNote ? 'Saving...' : 'Save note'}
            </button>
            {noteSaved && (
              <span style={{ fontSize: '11px', color: 'var(--accent-success)', fontWeight: 500 }}>
                Saved
              </span>
            )}
            {noteDirty && !savingNote && !noteSaved && (
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>Unsaved changes</span>
            )}
          </div>
        </div>
      </details>

      {row.platform && (
        <details style={{ marginTop: '10px' }}>
          <summary style={{ cursor: 'pointer', fontSize: '11px', color: 'var(--text-tertiary)', userSelect: 'none' }}>Platform</summary>
          <div style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '4px', fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>
            {row.platform}
          </div>
        </details>
      )}
    </div>
  );
}

// ----------------------------------------------------------------------------
// Shared styles
// ----------------------------------------------------------------------------
const th = { padding: '10px 14px', fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.5px' };
const td = { padding: '10px 14px', color: 'var(--text-primary)', verticalAlign: 'middle' };

function Pill({ children, kind = 'primary' }) {
  const colors = {
    primary: { bg: 'rgba(96,136,251,0.12)', fg: 'var(--accent-primary)' },
    success: { bg: 'rgba(110,231,183,0.12)', fg: 'var(--accent-success)' },
    danger:  { bg: 'rgba(251,113,133,0.14)', fg: 'var(--accent-danger)' }
  };
  const c = colors[kind] || colors.primary;
  return (
    <span style={{ display: 'inline-block', fontSize: '11px', padding: '2px 8px', borderRadius: '999px', background: c.bg, color: c.fg, fontWeight: 500, letterSpacing: '0.3px', textTransform: 'uppercase' }}>
      {children}
    </span>
  );
}

const btnSmall = (kind) => ({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '6px 10px',
  background: kind === 'danger' ? 'var(--accent-danger)' : kind === 'success' ? 'var(--accent-success)' : 'var(--accent-primary)',
  color: '#ffffff',
  border: 'none',
  borderRadius: '6px',
  fontSize: '11px',
  fontWeight: 500,
  fontFamily: 'inherit',
  cursor: 'pointer'
});

export default Admin;
