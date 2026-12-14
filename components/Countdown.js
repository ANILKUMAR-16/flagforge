'use client';
import { useEffect, useState } from 'react';

export function fmt(ms) {
  if (ms <= 0) return '00:00:00';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = String(Math.floor((s % 86400) / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return (d ? `${d}d ` : '') + `${h}:${m}:${ss}`;
}

// skew = serverNow - clientNow, so every player sees the same clock.
export default function Countdown({ to, skew = 0, className }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!to || now === null) return <span className={className}>--:--:--</span>;
  const left = new Date(to).getTime() - (now + skew);
  return <span className={`${className || ''} ${left < 5 * 60 * 1000 ? 'low' : ''}`}>{fmt(left)}</span>;
}
