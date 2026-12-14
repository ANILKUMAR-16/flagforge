import { redirect } from 'next/navigation';
import Nav from '@/components/Nav';
import LogoutButton from '@/components/LogoutButton';
import EventEditor from '@/components/EventEditor';
import { currentOrganizer } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Event — FlagForge' };

export default async function Page({ params }) {
  const org = await currentOrganizer();
  if (!org) redirect('/login');
  const { id } = await params;
  return (
    <>
      <Nav><a href="/dashboard" className="hide-sm">← All events</a><LogoutButton /></Nav>
      <EventEditor id={id} />
    </>
  );
}
