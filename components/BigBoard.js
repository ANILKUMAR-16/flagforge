'use client';
import { useEffect, useState } from 'react';
import Countdown from './Countdown';
import { Board } from './PlayClient';

export default function BigBoard({ slug }) {
  const [s, setS] = useState(null);
  const [skew, setSkew] = useState(0);
  const [origin, setOrigin] = useState('');
  useEffect(() => {
    setOrigin(location.origin);
    const load = async () => {
      const r = await fetch(`/api/play/${slug}`, { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      setSkew(new Date(j.now).getTime() - Date.now());
      setS(j);
    };
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [slug]);
  if (!s) return <main className="wrap page mono muted">connecting…</main>;
  const { event: ev, scoreboard, challenges } = s;
  const bloods = challenges.filter((c) => c.first_blood);
  return (
    <main className="wrap big-board">
      <div className="row between wrapflex" style={{ marginBottom: 24 }}>
        <div>
          <span className={`badge ${ev.status}`}>{ev.status}</span>
          <h1 style={{ fontSize: 44, marginTop: 10 }}>{ev.title}</h1>
          <div className="mono muted" style={{ marginTop: 6, fontSize: 18 }}>join → <span className="ok">{origin.replace(/^https?:\/\//, '')}/play/{ev.slug}</span></div>
        </div>
        {ev.status === 'live' && <div style={{ textAlign: 'right' }}><div className="mono muted">TIME LEFT</div><Countdown to={ev.ends_at} skew={skew} className="timer" /></div>}
      </div>
      <div className="layout2">
        <div className="panel pad"><Board rows={scoreboard.slice(0, 12)} big /></div>
        <div className="panel pad">
          <h3 style={{ marginBottom: 10 }}>🩸 First bloods</h3>
          {bloods.length === 0 ? <p className="muted">Nobody yet…</p> : bloods.map((c) => (
            <div key={c.id} className="row between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
              <span>{c.title}</span><span className="blood" style={{ fontSize: 14 }}>{c.first_blood}</span>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
