import Link from 'next/link';
import { redirect } from 'next/navigation';
import Nav from '@/components/Nav';
import LogoutButton from '@/components/LogoutButton';
import ConnectorCard from '@/components/ConnectorCard';
import NewEventButton from '@/components/NewEventButton';
import { currentOrganizer, baseUrl } from '@/lib/auth';
import { listEvents } from '@/lib/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dashboard — FlagForge' };

export default async function Dashboard() {
  const org = await currentOrganizer();
  if (!org) redirect('/login');
  const events = await listEvents(org.id);
  const base = await baseUrl();
  return (
    <>
      <Nav>
        <span className="mono small muted hide-sm">{org.email}</span>
        <LogoutButton />
      </Nav>
      <main className="wrap page">
        <div className="pagehead">
          <div>
            <div className="eyebrow">Organizer</div>
            <h1>Your CTF events</h1>
          </div>
          <NewEventButton />
        </div>
        <div className="layout2">
          <div className="evlist">
            {events.length === 0 && (
              <div className="panel pad muted">
                No events yet. Connect FlagForge to Claude (right) and ask:
                <pre className="data" style={{ marginTop: 12, whiteSpace: 'pre-wrap' }}>Create a 5-challenge beginner CTF called "Club Night" for my college security club, 90 minutes long.</pre>
              </div>
            )}
            {events.map((e) => (
              <Link key={e.id} href={`/dashboard/events/${e.id}`} className="panel evrow" style={{ color: 'inherit', textDecoration: 'none' }}>
                <div>
                  <div className="row" style={{ gap: 8, marginBottom: 6 }}>
                    <span className={`badge ${e.status}`}>{e.status}</span>
                    {e.created_via === 'claude' && <span className="badge claude">✦ made with Claude</span>}
                  </div>
                  <h3>{e.title}</h3>
                  <div className="mono tiny dim" style={{ marginTop: 4 }}>/play/{e.slug}</div>
                </div>
                <div className="stats">
                  <div><b>{e.challenge_count}</b><br />challenges</div>
                  <div><b>{e.player_count}</b><br />players</div>
                  <div><b>{e.solve_count}</b><br />solves</div>
                </div>
              </Link>
            ))}
          </div>
          <div className="side sticky">
            <ConnectorCard initialUrl={`${base}/api/mcp/${org.api_key}`} base={base} />
          </div>
        </div>
      </main>
    </>
  );
}
