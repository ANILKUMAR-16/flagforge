import { handle, requireOrg, body } from '@/lib/http';
import { updateChallenge, deleteChallenge, moveChallenge } from '@/lib/core';

export const PATCH = handle(async (req, { params }) => {
  const org = await requireOrg();
  const { id } = await params;
  const b = await body(req);
  if (b.move === 'up' || b.move === 'down') {
    await moveChallenge(org.id, id, b.move);
    return { ok: true };
  }
  return updateChallenge(org.id, id, b, 'app');
});

export const DELETE = handle(async (req, { params }) => {
  const org = await requireOrg();
  const { id } = await params;
  await deleteChallenge(org.id, id, 'app');
  return { ok: true };
});
