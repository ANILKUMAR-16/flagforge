import { cookies } from 'next/headers';
import { handle, body } from '@/lib/http';
import { unlockHint } from '@/lib/core';

export const POST = handle(async (req, { params }) => {
  const { slug } = await params;
  const jar = await cookies();
  const { challenge_id } = await body(req);
  return unlockHint(slug, jar.get('ff_p_' + slug)?.value, challenge_id);
});
