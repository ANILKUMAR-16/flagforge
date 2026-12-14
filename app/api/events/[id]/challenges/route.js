import { handle, requireOrg, body } from '@/lib/http';
import { addChallenges } from '@/lib/core';

export const POST = handle(async (req, { params }) => {
  const org = await requireOrg();
  const { id } = await params;
  const b = await body(req);
  const ids = await addChallenges(org.id, id, [b], 'app');
  return { id: ids[0] };
});
