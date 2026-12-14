import { NextResponse } from 'next/server';
import { handle, body } from '@/lib/http';
import { joinEvent } from '@/lib/core';

export const POST = handle(async (req, { params }) => {
  const { slug } = await params;
  const { name } = await body(req);
  const { token, name: n } = await joinEvent(slug, name);
  const res = NextResponse.json({ ok: true, name: n });
  res.cookies.set({ name: 'ff_p_' + slug, value: token, httpOnly: true, sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 60,
    secure: process.env.NODE_ENV === 'production' });
  return res;
});
