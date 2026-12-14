import { handle, requireOrg, body } from '@/lib/http';
import { listEvents, createEvent } from '@/lib/core';

export const GET = handle(async () => {
  const org = await requireOrg();
  return { events: await listEvents(org.id) };
});

export const POST = handle(async (req) => {
  const org = await requireOrg();
  const b = await body(req);
  const ev = await createEvent(org.id, { title: b.title || 'Untitled CTF', description: b.description, duration_minutes: b.duration_minutes }, 'app');
  return { id: ev.id, slug: ev.slug };
});
