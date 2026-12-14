import { NextResponse } from 'next/server';
import { UserError } from './core';
import { currentOrganizer } from './auth';

export function handle(fn) {
  return async (req, ctx) => {
    try {
      const res = await fn(req, ctx);
      return res instanceof Response ? res : NextResponse.json(res ?? { ok: true });
    } catch (e) {
      if (e instanceof UserError) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
    }
  };
}

export async function requireOrg() {
  const org = await currentOrganizer();
  if (!org) throw new UserError('Please log in', 401);
  return org;
}

export async function body(req) {
  try {
    return await req.json();
  } catch {
    return {};
  }
}
