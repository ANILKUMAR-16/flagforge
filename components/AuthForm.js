'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function AuthForm({ mode }) {
  const signup = mode === 'signup';
  const [f, setF] = useState({ name: '', email: signup ? '' : 'demo@flagforge.dev', password: signup ? '' : 'demo1234' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await fetch(`/api/auth/${mode}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setErr(j.error || 'Failed'); setBusy(false); return; }
    location.href = '/dashboard';
  }
  return (
    <form onSubmit={submit} className="panel pad stack authbox">
      <h1 style={{ fontSize: 24 }}>{signup ? 'Create organizer account' : 'Organizer login'}</h1>
      {!signup && <p className="muted small" style={{ margin: 0 }}>Demo account is pre-filled — just press log in.</p>}
      {signup && (
        <label className="f"><span>Name / club</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="College Security Club" /></label>
      )}
      <label className="f"><span>Email</span><input type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
      <label className="f"><span>Password</span><input type="password" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
      {err && <div className="err">{err}</div>}
      <button className="btn primary" disabled={busy} style={{ width: '100%' }}>{busy ? '...' : signup ? 'Create account' : 'Log in'}</button>
      <p className="small muted" style={{ textAlign: 'center' }}>
        {signup ? <>Have an account? <Link href="/login">Log in</Link></> : <>New here? <Link href="/signup">Create an account</Link></>}
      </p>
    </form>
  );
}
