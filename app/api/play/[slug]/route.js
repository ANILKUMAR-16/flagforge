import { cookies } from 'next/headers';
import { handle } from '@/lib/http';
import { publicState } from '@/lib/core';

export const dynamic = 'force-dynamic';

export const GET = handle(async (req, { params }) => {
  const { slug } = await params;
  const jar = await cookies();
  return publicState(slug, jar.get('ff_p_' + slug)?.value);
});
