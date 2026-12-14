'use client';
import { useState } from 'react';
export default function NewEventButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button className="btn" disabled={busy} onClick={async () => {
      setBusy(true);
      const r = await fetch('/api/events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Untitled CTF' }) });
      const j = await r.json();
      if (j.id) location.href = `/dashboard/events/${j.id}`; else setBusy(false);
    }}>+ New event manually</button>
  );
}
