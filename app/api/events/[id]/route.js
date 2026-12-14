import { handle, requireOrg, body } from '@/lib/http';
import { getEventForOrganizer, updateEvent, deleteEvent } from '@/lib/core';

export const GET = handle(async (req, { params }) => {
  const org = await requireOrg();
  const { id } = await params;
  return getEventForOrganizer(org.id, id);
});

export const PATCH = handle(async (req, { params }) => {
  const org = await requireOrg();
  const { id } = await params;
  return updateEvent(org.id, id, await body(req), 'app');
});

export const DELETE = handle(async (req, { params }) => {
  const org = await requireOrg();
  const { id } = await params;
  await deleteEvent(org.id, id);
  return { ok: true };
});
