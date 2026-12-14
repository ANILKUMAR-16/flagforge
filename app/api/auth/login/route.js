import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { db, ready } from '@/lib/db';
import { makeSessionCookie } from '@/lib/auth';
import { handle, body } from '@/lib/http';
import { UserError } from '@/lib/core';

export const POST = handle(async (req) => {
  await ready();
  const { email, password } = await body(req);
  const [org] = await db()`select id, password_hash from organizers where email = ${String(email || '').toLowerCase().trim()}`;
  if (!org || !bcrypt.compareSync(String(password || ''), org.password_hash)) throw new UserError('Wrong email or password', 401);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(makeSessionCookie(org.id));
  return res;
});
