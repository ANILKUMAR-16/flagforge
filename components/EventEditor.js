'use client';
import { useEffect, useState, useCallback } from 'react';
import Countdown from './Countdown';

const CATS = ['crypto', 'web', 'forensics', 'reverse', 'osint', 'pwn', 'misc'];
const DIFFS = ['easy', 'medium', 'hard'];
const BLANK = { title: '', category: 'crypto', difficulty: 'easy', points: 100, hint_cost: 0, description: '', data: '', hint: '', flag: '' };

async function api(url, method = 'GET', body) {
  const r = await fetch(url, { method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}

function ChallengeForm({ value, onChange, onSave, onCancel, isNew, flagFormat }) {
  const set = (k) => (e) => onChange({ ...value, [k]: e.target.value });
  return (
    <div className="stack" style={{ marginTop: 14 }}>
      <label className="f"><span>Title</span><input value={value.title} onChange={set('title')} /></label>
      <div className="grid4">
        <label className="f"><span>Category</span><select value={value.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="f"><span>Difficulty</span><select value={value.difficulty} onChange={set('difficulty')}>{DIFFS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="f"><span>Points</span><input type="number" value={value.points} onChange={set('points')} /></label>
        <label className="f"><span>Hint cost</span><input type="number" value={value.hint_cost} onChange={set('hint_cost')} /></label>
      </div>
      <label className="f"><span>Description (shown to players)</span><textarea rows={3} value={value.description} onChange={set('description')} style={{ fontFamily: 'var(--sans)', fontSize: 14 }} /></label>
      <label className="f"><span>Data (ciphertext, logs, code…)</span><textarea rows={5} value={value.data} onChange={set('data')} /></label>
      <label className="f"><span>Hint</span><input value={value.hint} onChange={set('hint')} /></label>
      <label className="f">
        <span>{isNew ? 'Flag' : 'Replace flag'} 🔒</span>
        <input value={value.flag} onChange={set('flag')} placeholder={isNew ? 'flag{...}' : `Leave blank to keep the current flag (${flagFormat})`} className="mono" />
      </label>
      <div className="row">
        <button className="btn primary" onClick={onSave}>{isNew ? 'Add challenge' : 'Save changes'}</button>
        <button className="btn ghost" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}

export default function EventEditor({ id }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [drafts, setDrafts] = useState({});
  const [adding, setAdding] = useState(null);
  const [evDraft, setEvDraft] = useState(null);
  const [toast, setToast] = useState(null);
  const [origin, setOrigin] = useState('');

  const flash = (text, kind = 'good') => { setToast({ text, kind }); setTimeout(() => setToast(null), 2200); };
  const load = useCallback(async () => {
    try { setD(await api(`/api/events/${id}`)); setErr(''); } catch (e) { setErr(e.message); }
  }, [id]);

  useEffect(() => {
    setOrigin(location.origin);
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [load]);

  async function run(fn, okMsg) {
    try { await fn(); if (okMsg) flash(okMsg); await load(); return true; } catch (e) { flash(e.message, 'bad'); return false; }
  }

  if (err && !d) return <main className="wrap page"><div className="panel pad err">{err}</div></main>;
  if (!d) return <main className="wrap page muted mono">loading…</main>;

  const { event: ev, challenges, scoreboard, activity, players } = d;
  const playUrl = `${origin}/play/${ev.slug}`;
  const totalSolves = challenges.reduce((a, c) => a + c.solves, 0);
  const wrong = challenges.reduce((a, c) => a + c.wrong_attempts, 0);
  const totalPts = challenges.reduce((a, c) => a + c.points, 0);

  return (
    <main className="wrap page">
      <div className="pagehead">
        <div className="grow">
          <div className="row wrapflex" style={{ gap: 8, marginBottom: 8 }}>
            <span className={`badge ${ev.status}`}>{ev.status}</span>
            {ev.created_via === 'claude' && <span className="badge claude">✦ made with Claude</span>}
            {ev.status === 'live' && <span className="mono small muted">ends in <Countdown to={ev.ends_at} /></span>}
          </div>
          {evDraft ? (
            <div className="stack panel pad" style={{ maxWidth: 680 }}>
              <label className="f"><span>Title</span><input value={evDraft.title} onChange={(e) => setEvDraft({ ...evDraft, title: e.target.value })} /></label>
              <label className="f"><span>Description</span><textarea rows={3} style={{ fontFamily: 'var(--sans)', fontSize: 14 }} value={evDraft.description} onChange={(e) => setEvDraft({ ...evDraft, description: e.target.value })} /></label>
              <label className="f" style={{ maxWidth: 200 }}><span>Duration (minutes)</span><input type="number" value={evDraft.duration_minutes} onChange={(e) => setEvDraft({ ...evDraft, duration_minutes: e.target.value })} /></label>
              <div className="row">
                <button className="btn primary" onClick={async () => { if (await run(() => api(`/api/events/${id}`, 'PATCH', evDraft), 'Event saved')) setEvDraft(null); }}>Save</button>
                <button className="btn ghost" onClick={() => setEvDraft(null)}>Cancel</button>
              </div>
            </div>
          ) : (
            <>
              <h1>{ev.title} <button className="btn sm ghost" onClick={() => setEvDraft({ title: ev.title, description: ev.description, duration_minutes: ev.duration_minutes })}>✎ edit</button></h1>
              {ev.description && <p className="muted" style={{ maxWidth: 720, marginBottom: 0 }}>{ev.description}</p>}
              <div className="mono tiny dim" style={{ marginTop: 6 }}>{ev.duration_minutes >= 1440 ? `${Math.round(ev.duration_minutes / 1440)} days` : ev.duration_minutes >= 60 ? `${Math.floor(ev.duration_minutes / 60)}h ${ev.duration_minutes % 60 ? (ev.duration_minutes % 60) + 'm' : ''}` : `${ev.duration_minutes} min`} · id {ev.id}</div>
            </>
          )}
        </div>
        <div className="stack" style={{ minWidth: 280 }}>
          <div className="keybox"><code>{playUrl}</code><button className="btn sm" onClick={() => { navigator.clipboard.writeText(playUrl); flash('Player link copied'); }}>Copy</button></div>
          <div className="row wrapflex">
            {ev.status !== 'live' && <button className="btn primary" onClick={() => run(() => api(`/api/events/${id}`, 'PATCH', { status: 'live' }), 'Event is LIVE')}>▶ Go live</button>}
            {ev.status === 'live' && <button className="btn danger" onClick={() => confirm('End the event now? Submissions will close.') && run(() => api(`/api/events/${id}`, 'PATCH', { status: 'ended' }), 'Event ended')}>■ End event</button>}
            {ev.status !== 'draft' && <button className="btn ghost sm" onClick={() => confirm('Back to draft? Players stay, the clock resets.') && run(() => api(`/api/events/${id}`, 'PATCH', { status: 'draft' }), 'Back to draft')}>Reset to draft</button>}
            <a className="btn sm" href={`/play/${ev.slug}`} target="_blank">Player view ↗</a>
            <a className="btn sm" href={`/play/${ev.slug}/board`} target="_blank">Projector ↗</a>
          </div>
        </div>
      </div>

      <div className="kpis">
        <div className="panel kpi"><div className="v">{players}</div><div className="l">players</div></div>
        <div className="panel kpi"><div className="v">{challenges.length}<span className="small muted"> / {totalPts} pts</span></div><div className="l">challenges</div></div>
        <div className="panel kpi"><div className="v ok">{totalSolves}</div><div className="l">solves</div></div>
        <div className="panel kpi"><div className="v" style={{ color: 'var(--red)' }}>{wrong}</div><div className="l">wrong flags</div></div>
      </div>

      <div className="layout2">
        <div>
          {challenges.length === 0 && !adding && (
            <div className="panel pad muted">No challenges yet. Ask Claude to <i>“add 5 beginner crypto challenges to {ev.title}”</i> or add one manually.</div>
          )}
          {challenges.map((c, i) => {
            const draft = drafts[c.id];
            const rate = players ? Math.round((c.solves / players) * 100) : 0;
            return (
              <div key={c.id} className={`panel chcard ${draft ? 'editing' : ''}`}>
                <div className="chhead">
                  <div className="grow">
                    <div className="meta">
                      <span className={`cat ${c.category}`}>{c.category}</span>
                      <span className={`mono tiny diff ${c.difficulty}`}>{c.difficulty}</span>
                      <span className="mono small" style={{ color: 'var(--green)' }}>{c.points} pts</span>
                      {c.created_via === 'claude' && <span className="badge claude" style={{ fontSize: 10 }}>✦ Claude</span>}
                    </div>
                    <h4 style={{ marginTop: 6 }}>{c.title}</h4>
                  </div>
                  {!draft && (
                    <div className="row" style={{ gap: 6 }}>
                      <button className="btn sm" onClick={() => setDrafts({ ...drafts, [c.id]: { title: c.title, category: c.category, difficulty: c.difficulty, points: c.points, hint_cost: c.hint_cost, description: c.description, data: c.data, hint: c.hint, flag: '' } })}>Edit</button>
                      <button className="btn sm ghost" disabled={i === 0} onClick={() => run(() => api(`/api/challenges/${c.id}`, 'PATCH', { move: 'up' }))}>↑</button>
                      <button className="btn sm ghost" disabled={i === challenges.length - 1} onClick={() => run(() => api(`/api/challenges/${c.id}`, 'PATCH', { move: 'down' }))}>↓</button>
                      <button className="btn sm danger" onClick={() => confirm(`Delete "${c.title}"?`) && run(() => api(`/api/challenges/${c.id}`, 'DELETE'), 'Deleted')}>✕</button>
                    </div>
                  )}
                </div>
                {draft ? (
                  <ChallengeForm
                    value={draft}
                    flagFormat={c.flag_format}
                    onChange={(v) => setDrafts({ ...drafts, [c.id]: v })}
                    onCancel={() => { const n = { ...drafts }; delete n[c.id]; setDrafts(n); }}
                    onSave={async () => {
                      const patch = {};
                      for (const [k, v] of Object.entries(draft)) if (k === 'flag' ? v.trim() : String(v) !== String(c[k] ?? '')) patch[k] = v;
                      if (!Object.keys(patch).length) { const n = { ...drafts }; delete n[c.id]; setDrafts(n); return; }
                      if (await run(() => api(`/api/challenges/${c.id}`, 'PATCH', patch), 'Challenge saved')) {
                        const n = { ...drafts }; delete n[c.id]; setDrafts(n);
                      }
                    }}
                  />
                ) : (
                  <>
                    <p className="small muted desc" style={{ margin: '8px 0 0', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{c.description}</p>
                    <div className="stats" style={{ marginTop: 10, fontSize: 12 }}>
                      <span>✓ {c.solves} solves</span>
                      <span>✗ {c.wrong_attempts} wrong</span>
                      <span>💡 {c.hints_used} hints</span>
                      <span>🔒 {c.flag_format}</span>
                      {c.first_blood && <span className="blood">🩸 {c.first_blood}</span>}
                    </div>
                    {players > 0 && <div className="bar-mini" title={`${rate}% of players solved`}><i style={{ width: `${rate}%` }} /></div>}
                  </>
                )}
              </div>
            );
          })}
          <div style={{ marginTop: 14 }}>
            {adding ? (
              <div className="panel chcard editing">
                <h4>New challenge</h4>
                <ChallengeForm value={adding} isNew onChange={setAdding} onCancel={() => setAdding(null)}
                  onSave={async () => { if (await run(() => api(`/api/events/${id}/challenges`, 'POST', adding), 'Challenge added')) setAdding(null); }} />
              </div>
            ) : (
              <button className="btn" onClick={() => setAdding({ ...BLANK })}>+ Add challenge</button>
            )}
          </div>
          <div style={{ marginTop: 40 }}>
            <button className="btn danger sm" onClick={async () => { if (confirm('Delete this whole event, its players and results? This cannot be undone.')) { await api(`/api/events/${id}`, 'DELETE'); location.href = '/dashboard'; } }}>Delete event</button>
          </div>
        </div>

        <div className="side sticky">
          <div className="panel pad">
            <div className="row between" style={{ marginBottom: 8 }}><h3 style={{ fontSize: 15 }}>Scoreboard</h3><span className="mono tiny dim">live</span></div>
            {scoreboard.length === 0 ? <p className="small muted">No players yet. Share the player link.</p> : (
              <table className="tbl"><tbody>
                {scoreboard.slice(0, 10).map((r) => (
                  <tr key={r.id}><td className={`rank r${r.rank}`}>#{r.rank}</td><td>{r.name}</td><td className="pts">{r.score}</td></tr>
                ))}
              </tbody></table>
            )}
          </div>
          <div className="panel pad">
            <h3 style={{ fontSize: 15, marginBottom: 6 }}>Activity</h3>
            <ul className="feed">
              {activity.map((a, i) => (
                <li key={i}>
                  <span className="src" style={{ color: a.source === 'claude' ? 'var(--violet)' : a.source === 'player' ? 'var(--red)' : 'var(--cyan)' }}>
                    {a.source === 'claude' ? '✦' : a.source === 'player' ? '⚑' : '✎'}
                  </span>
                  <span>{a.message}<br /><span className="tiny dim mono">{a.source} · {new Date(a.created_at).toLocaleTimeString()}</span></span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
      {toast && <div className={`toast ${toast.kind}`}>{toast.text}</div>}
    </main>
  );
}
