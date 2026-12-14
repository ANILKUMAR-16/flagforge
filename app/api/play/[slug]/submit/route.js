import { cookies } from 'next/headers';
import { handle, body } from '@/lib/http';
import { submitFlag } from '@/lib/core';

export const POST = handle(async (req, { params }) => {
  const { slug } = await params;
  const jar = await cookies();
  const { challenge_id, flag } = await body(req);
  return submitFlag(slug, jar.get('ff_p_' + slug)?.value, challenge_id, flag);
});
