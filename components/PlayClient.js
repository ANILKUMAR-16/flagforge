'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import Countdown from './Countdown';

async function post(url, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}

function Board({ rows, big }) {
  if (!rows.length) return <p className="muted small">No teams yet.</p>;
  return (
    <table className="tbl">
      <thead><tr><th>#</th><th>Team</th><th style={{ textAlign: 'right' }}>Solves</th><th style={{ textAlign: 'right' }}>Score</th></tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name} className={r.me ? 'me' : ''}>
            <td className={`rank r${r.rank}`}>{r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : r.rank}</td>
            <td>{r.name}{r.me && <span className="mono tiny ok"> (you)</span>}</td>
            <td className="mono" style={{ textAlign: 'right' }}>{r.solves}</td>
            <td className="pts">{r.score}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function PlayClient({ slug }) {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const [name, setName] = useState('');
  const [open, setOpen] = useState(null);
  const [flag, setFlag] = useState('');
  const [result, setResult] = useState(null);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const skew = useRef(0);

  const load = useCallback(async () => {
    const r = await fetch(`/api/play/${slug}`, { cache: 'no-store' });
    const j = await r.json();
    if (!r.ok) { setErr(j.error || 'Not found'); return; }
    skew.current = new Date(j.now).getTime() - Date.now();
    setS(j);
  }, [slug]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  const flash = (text, kind = 'good') => { setToast({ text, kind }); setTimeout(() => setToast(null), 2600); };

  if (err) return <main className="wrap"><div className="panel pad center-card"><h2>⚑ 404</h2><p className="muted">{err}</p></div></main>;
  if (!s) return <main className="wrap page mono muted">connecting…</main>;

  const { event: ev, me, challenges, scoreboard } = s;
  const current = open ? challenges.find((c) => c.id === open) : null;

  async function join(e) {
    e.preventDefault();
    setBusy(true);
    try { await post(`/api/play/${slug}/join`, { name }); await load(); flash(`Welcome, ${name.trim()}!`); } catch (e2) { flash(e2.message, 'bad'); }
    setBusy(false);
  }
  async function submit(e) {
    e.preventDefault();
    if (!flag.trim()) return;
    setBusy(true); setResult(null);
    try {
      const r = await post(`/api/play/${slug}/submit`, { challenge_id: open, flag });
      if (r.correct) {
        setResult({ ok: true, text: r.already ? 'Already solved.' : r.first_blood ? `🩸 FIRST BLOOD! +${r.points} pts` : `Correct! +${r.points} pts` });
        setFlag('');
        await load();
      } else setResult({ ok: false, text: 'Wrong flag. Try again.' });
    } catch (e2) { setResult({ ok: false, text: e2.message }); }
    setBusy(false);
  }
  async function hint() {
    if (!confirm(`Unlock the hint for ${current.hint_cost} points?`)) return;
    try { await post(`/api/play/${slug}/hint`, { challenge_id: open }); await load(); } catch (e2) { flash(e2.message, 'bad'); }
  }

  const header = (
    <div className="arena-head">
      <div>
        <div className="row" style={{ gap: 8, marginBottom: 10 }}>
          <span className={`badge ${ev.status}`}>{ev.status === 'draft' ? 'starting soon' : ev.status}</span>
          <span className="mono small muted">{ev.players} teams</span>
        </div>
        <h1>{ev.title}</h1>
        {ev.description && <p className="muted" style={{ maxWidth: 680, marginBottom: 0 }}>{ev.description}</p>}
      </div>
      {ev.status === 'live' && (
        <div style={{ textAlign: 'right' }}>
          <div className="mono tiny muted">TIME LEFT</div>
          <Countdown to={ev.ends_at} skew={skew.current} className="timer" />
        </div>
      )}
    </div>
  );

  if (!me && ev.status !== 'ended') {
    return (
      <main className="wrap page">
        {header}
        <div className="layout2">
          <form className="panel pad stack" onSubmit={join} style={{ maxWidth: 520 }}>
            <h2 style={{ fontSize: 20 }}>Join the event</h2>
            <p className="muted small" style={{ margin: 0 }}>Pick a team name. It shows on the scoreboard. No account needed.</p>
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. null_pointers" maxLength={32} className="mono" />
            <button className="btn primary lg" disabled={busy || name.trim().length < 2}>Enter arena →</button>
          </form>
          <div className="panel pad"><h3 style={{ fontSize: 15, marginBottom: 8 }}>Scoreboard</h3><Board rows={scoreboard.slice(0, 10)} /></div>
        </div>
        {toast && <div className={`toast ${toast.kind}`}>{toast.text}</div>}
      </main>
    );
  }

  return (
    <main className="wrap page" style={{ paddingTop: 0 }}>
      {header}
      {me && (
        <div className="panel mebar">
          <span>team <b>{me.name}</b></span>
          <span>score <b>{me.score}</b></span>
          <span>rank <b>{me.rank ? `#${me.rank}` : '-'}</b> / {ev.players}</span>
          <span>solved <b>{me.solves}</b> / {challenges.length}</span>
        </div>
      )}

      {ev.status === 'draft' && (
        <div className="panel pad center-card">
          <h2 style={{ fontSize: 22 }}>⏳ Waiting for the organizer</h2>
          <p className="muted">You're in. Challenges unlock the moment the event goes live — this page updates automatically.</p>
        </div>
      )}
      {ev.status === 'ended' && (
        <div className="panel pad" style={{ marginBottom: 20, borderColor: 'var(--amber)' }}>
          <b className="mono" style={{ color: 'var(--amber)' }}>■ Event over.</b> <span className="muted">Final standings below.</span>
        </div>
      )}

      {ev.status !== 'draft' && (
        <div className="layout2">
          <div className="tiles">
            {challenges.map((c) => (
              <button key={c.id} className={`panel tile ${c.solved ? 'solved' : ''}`} onClick={() => { setOpen(c.id); setFlag(''); setResult(null); }}>
                <div className="row" style={{ gap: 8 }}><span className={`cat ${c.category}`}>{c.category}</span><span className={`mono tiny diff ${c.difficulty}`}>{c.difficulty}</span></div>
                <h4>{c.title}</h4>
                <div className="row between">
                  <span className="p">{c.points}</span>
                  <span className="mono tiny muted">{c.solves} solve{c.solves === 1 ? '' : 's'}</span>
                </div>
                {c.first_blood && <div className="blood" style={{ marginTop: 6 }}>🩸 {c.first_blood}</div>}
              </button>
            ))}
          </div>
          <div className="panel pad sticky"><h3 style={{ fontSize: 15, marginBottom: 8 }}>Scoreboard</h3><Board rows={scoreboard.slice(0, 15)} /></div>
        </div>
      )}

      {current && (
        <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && setOpen(null)}>
          <div className="panel pad modal stack">
            <div className="row between">
              <div className="row" style={{ gap: 10 }}>
                <span className={`cat ${current.category}`}>{current.category}</span>
                <span className={`mono tiny diff ${current.difficulty}`}>{current.difficulty}</span>
                <span className="mono ok">{current.points} pts</span>
              </div>
              <button className="btn sm ghost" onClick={() => setOpen(null)}>✕</button>
            </div>
            <h2 style={{ fontSize: 24 }}>{current.title} {current.solved && <span className="badge live" style={{ verticalAlign: 'middle' }}>solved</span>}</h2>
            <p className="desc">{current.description}</p>
            {current.data && (
              <div className="copywrap">
                <pre className="data">{current.data}</pre>
                <button className="btn sm" onClick={() => { navigator.clipboard.writeText(current.data); flash('Copied'); }}>Copy</button>
              </div>
            )}
            {current.has_hint && (current.hint ? <div className="hintbox">💡 {current.hint}</div> : (
              me && ev.status === 'live' && !current.solved && <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={hint}>💡 Unlock hint (−{current.hint_cost} pts)</button>
            ))}
            {me && ev.status === 'live' && !current.solved && (
              <form onSubmit={submit} className="row">
                <input className="mono" value={flag} onChange={(e) => setFlag(e.target.value)} placeholder={current.flag_format} autoFocus />
                <button className="btn primary" disabled={busy}>Submit</button>
              </form>
            )}
            {result && <div className={`mono ${result.ok ? 'ok' : 'err'}`} style={{ fontSize: 15 }}>{result.text}</div>}
          </div>
        </div>
      )}
      {toast && <div className={`toast ${toast.kind}`}>{toast.text}</div>}
    </main>
  );
}

export { Board };
