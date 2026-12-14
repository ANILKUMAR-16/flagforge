import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';
import { db, ready, rid, newApiKey } from '@/lib/db';
import { makeSessionCookie } from '@/lib/auth';
import { handle, body } from '@/lib/http';
import { UserError } from '@/lib/core';

export const POST = handle(async (req) => {
  await ready();
  const { email, password, name } = await body(req);
  const e = String(email || '').toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw new UserError('Enter a valid email');
  if (String(password || '').length < 8) throw new UserError('Password must be at least 8 characters');
  const n = String(name || '').trim().slice(0, 60) || e.split('@')[0];
  const id = rid('org_');
  try {
    await db()`insert into organizers (id, email, name, password_hash, api_key)
               values (${id}, ${e}, ${n}, ${bcrypt.hashSync(String(password), 10)}, ${newApiKey()})`;
  } catch (err) {
    if (err.code === '23505') throw new UserError('An account with that email already exists');
    throw err;
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(makeSessionCookie(id));
  return res;
});
