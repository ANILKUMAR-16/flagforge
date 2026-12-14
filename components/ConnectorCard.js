'use client';
import { useState } from 'react';

export default function ConnectorCard({ initialUrl, base }) {
  const [url, setUrl] = useState(initialUrl);
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState('');
  const masked = url.replace(/(ffk_[a-f0-9]{4})[a-f0-9]+/, '$1••••••••••••');
  async function copy() {
    await navigator.clipboard.writeText(url);
    setMsg('Copied!'); setTimeout(() => setMsg(''), 1500);
  }
  async function regen() {
    if (!confirm('Generate a new connector URL? The old one will stop working in Claude.')) return;
    const r = await fetch('/api/apikey', { method: 'POST' });
    const j = await r.json();
    if (j.api_key) { setUrl(`${base}/api/mcp/${j.api_key}`); setShow(true); setMsg('New URL generated'); }
  }
  return (
    <div className="panel pad stack">
      <div className="row between"><h3 style={{ fontSize: 15 }}>Connect Claude</h3><span className="badge claude">MCP</span></div>
      <p className="small muted" style={{ margin: 0 }}>Your private connector URL. Anyone with it can manage your events — keep it secret.</p>
      <div className="keybox"><code>{show ? url : masked}</code></div>
      <div className="row">
        <button className="btn primary sm grow" onClick={copy}>{msg || 'Copy URL'}</button>
        <button className="btn sm" onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button>
        <button className="btn sm ghost" onClick={regen} title="Rotate">↻</button>
      </div>
      <ol className="small muted" style={{ paddingLeft: 18, margin: 0 }}>
        <li>In Claude open <b>Settings → Connectors</b></li>
        <li>Click <b>Add custom connector</b></li>
        <li>Name it <b>FlagForge</b>, paste the URL, click <b>Add</b></li>
        <li>In a chat, enable FlagForge from the tools menu and ask for a CTF</li>
      </ol>
    </div>
  );
}
