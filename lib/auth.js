import crypto from 'crypto';
import { cookies } from 'next/headers';
import { db, ready } from './db';

const COOKIE = 'ff_session';
const secret = () => process.env.SESSION_SECRET || 'dev-only-secret-change-me';
const sign = (v) => crypto.createHmac('sha256', secret()).update(v).digest('base64url');

export function makeSessionCookie(orgId) {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 14;
  const v = `${orgId}.${exp}`;
  return {
    name: COOKIE,
    value: `${v}.${sign(v)}`,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 14,
  };
}

export function clearSessionCookie() {
  return { name: COOKIE, value: '', path: '/', maxAge: 0 };
}

function parse(raw) {
  if (!raw) return null;
  const parts = raw.split('.');
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  const good = sign(`${id}.${exp}`);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  if (Number(exp) < Date.now()) return null;
  return id;
}

export async function currentOrganizer() {
  await ready();
  const jar = await cookies();
  const id = parse(jar.get(COOKIE)?.value);
  if (!id) return null;
  const [org] = await db()`select id, email, name, api_key from organizers where id = ${id}`;
  return org || null;
}

export async function organizerByKey(key) {
  if (!key || !/^ffk_[a-f0-9]{36}$/.test(key)) return null;
  await ready();
  const [org] = await db()`select id, email, name from organizers where api_key = ${key}`;
  return org || null;
}

export async function baseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  const { headers } = await import('next/headers');
  const h = await headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}
