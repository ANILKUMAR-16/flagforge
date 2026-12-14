import crypto from 'crypto';
import { db, ready, rid, newSlug, hashFlag } from './db';

export class UserError extends Error {
  constructor(msg, status = 400) {
    super(msg);
    this.status = status;
  }
}

export const CATEGORIES = ['crypto', 'web', 'forensics', 'reverse', 'osint', 'pwn', 'misc'];
export const DIFFICULTIES = ['easy', 'medium', 'hard'];
const DEFAULT_POINTS = { easy: 100, medium: 200, hard: 350 };

const clampInt = (v, lo, hi, d) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
};
const str = (v, max) => (v == null ? '' : String(v)).slice(0, max);

function flagFormat(flag) {
  const m = /^([^{]+)\{/.exec(String(flag).trim());
  return m ? `${m[1]}{...}` : 'exact text';
}

// Validate + normalize challenge input. `partial` = only touch provided fields (for updates).
function normChallenge(c, partial = false) {
  const out = {};
  const has = (k) => c[k] !== undefined && c[k] !== null;
  if (!partial || has('title')) {
    out.title = str(c.title, 120).trim();
    if (!out.title) throw new UserError('Challenge title is required');
  }
  if (!partial || has('category')) {
    const cat = String(c.category || 'misc').toLowerCase().trim();
    out.category = CATEGORIES.includes(cat) ? cat : 'misc';
  }
  if (!partial || has('difficulty')) {
    const d = String(c.difficulty || 'easy').toLowerCase().trim();
    out.difficulty = DIFFICULTIES.includes(d) ? d : 'easy';
  }
  if (!partial || has('points')) out.points = clampInt(c.points, 10, 2000, DEFAULT_POINTS[out.difficulty || 'easy']);
  if (!partial || has('description')) out.description = str(c.description, 5000);
  if (!partial || has('data')) out.data = str(c.data, 20000);
  if (!partial || has('hint')) out.hint = str(c.hint, 2000);
  if (!partial || has('hint_cost')) out.hint_cost = clampInt(c.hint_cost, 0, 2000, 0);
  if (!partial || (has('flag') && String(c.flag).trim() !== '')) {
    const f = str(c.flag, 200).trim();
    if (!f) throw new UserError(`Challenge "${out.title || c.title || ''}" needs a flag`);
    out.flag = f;
  }
  return out;
}

function effectiveStatus(ev) {
  if (ev.status === 'live' && ev.ends_at && new Date(ev.ends_at) < new Date()) return 'ended';
  return ev.status;
}

async function log(sql, eventId, source, message) {
  await sql`insert into activity (event_id, source, message) values (${eventId}, ${source}, ${message})`;
}

async function ownedEvent(sql, orgId, idOrSlug) {
  const key = String(idOrSlug || '').trim();
  const [ev] = await sql`select * from events where organizer_id = ${orgId} and (id = ${key} or slug = ${key})`;
  if (!ev) throw new UserError('Event not found', 404);
  return ev;
}

async function ownedChallenge(sql, orgId, chId) {
  const [row] = await sql`select c.*, e.flag_salt, e.organizer_id from challenges c join events e on e.id = c.event_id
                          where c.id = ${String(chId || '')} and e.organizer_id = ${orgId}`;
  if (!row) throw new UserError('Challenge not found', 404);
  return row;
}

async function insertChallenges(sql, ev, list, source) {
  const [{ max }] = await sql`select coalesce(max(position), -1)::int as max from challenges where event_id = ${ev.id}`;
  let pos = max + 1;
  const ids = [];
  for (const raw of list) {
    const c = normChallenge(raw);
    const id = rid('ch_');
    await sql`insert into challenges (id, event_id, title, category, difficulty, points, description, data, hint, hint_cost, flag_hash, flag_format, position, created_via)
              values (${id}, ${ev.id}, ${c.title}, ${c.category}, ${c.difficulty}, ${c.points}, ${c.description}, ${c.data}, ${c.hint},
                      ${Math.min(c.hint_cost, c.points)}, ${hashFlag(ev.flag_salt, c.flag)}, ${flagFormat(c.flag)}, ${pos++}, ${source})`;
    ids.push(id);
  }
  return ids;
}

// ---------- organizer operations (used by both the web UI and MCP) ----------

export async function listEvents(orgId) {
  await ready();
  const rows = await db()`
    select e.*,
      (select count(*)::int from challenges c where c.event_id = e.id) as challenge_count,
      (select count(*)::int from players p where p.event_id = e.id) as player_count,
      (select count(*)::int from solves s where s.event_id = e.id) as solve_count
    from events e where e.organizer_id = ${orgId} order by e.created_at desc`;
  return rows.map((r) => ({ ...r, status: effectiveStatus(r), flag_salt: undefined }));
}

export async function createEvent(orgId, input, source = 'app') {
  await ready();
  const title = str(input.title, 140).trim();
  if (!title) throw new UserError('Event title is required');
  const list = Array.isArray(input.challenges) ? input.challenges : [];
  if (list.length > 40) throw new UserError('At most 40 challenges per event');
  list.forEach((c) => normChallenge(c)); // validate everything before writing anything
  return db().begin(async (sql) => {
    const ev = {
      id: rid('ev_'),
      slug: newSlug(),
      flag_salt: crypto.randomBytes(16).toString('hex'),
    };
    await sql`insert into events (id, organizer_id, slug, title, description, duration_minutes, flag_salt, created_via)
              values (${ev.id}, ${orgId}, ${ev.slug}, ${title}, ${str(input.description, 3000)},
                      ${clampInt(input.duration_minutes, 10, 60 * 24 * 30, 120)}, ${ev.flag_salt}, ${source})`;
    await insertChallenges(sql, ev, list, source);
    await log(sql, ev.id, source, `Event created${list.length ? ` with ${list.length} challenge${list.length > 1 ? 's' : ''}` : ''}`);
    return ev;
  });
}

export async function updateEvent(orgId, idOrSlug, patch, source = 'app') {
  await ready();
  return db().begin(async (sql) => {
    const ev = await ownedEvent(sql, orgId, idOrSlug);
    const changes = [];
    if (patch.title !== undefined) {
      const t = str(patch.title, 140).trim();
      if (!t) throw new UserError('Title cannot be empty');
      await sql`update events set title = ${t} where id = ${ev.id}`;
      changes.push('title');
    }
    if (patch.description !== undefined) {
      await sql`update events set description = ${str(patch.description, 3000)} where id = ${ev.id}`;
      changes.push('description');
    }
    if (patch.duration_minutes !== undefined) {
      const d = clampInt(patch.duration_minutes, 10, 60 * 24 * 30, ev.duration_minutes);
      await sql`update events set duration_minutes = ${d} where id = ${ev.id}`;
      if (effectiveStatus(ev) === 'live') await sql`update events set ends_at = started_at + make_interval(mins => ${d}::int) where id = ${ev.id}`;
      changes.push('duration');
    }
    if (patch.status !== undefined) {
      const s = String(patch.status);
      if (!['draft', 'live', 'ended'].includes(s)) throw new UserError('status must be draft, live or ended');
      if (s === 'live') {
        const [{ n }] = await sql`select count(*)::int as n from challenges where event_id = ${ev.id}`;
        if (!n) throw new UserError('Add at least one challenge before going live');
        await sql`update events set status = 'live', started_at = now(),
                  ends_at = now() + make_interval(mins => duration_minutes) where id = ${ev.id}`;
      } else if (s === 'ended') {
        await sql`update events set status = 'ended', ends_at = least(coalesce(ends_at, now()), now()) where id = ${ev.id}`;
      } else {
        await sql`update events set status = 'draft', started_at = null, ends_at = null where id = ${ev.id}`;
      }
      changes.push(`status → ${s}`);
    }
    await sql`update events set updated_at = now() where id = ${ev.id}`;
    if (changes.length) await log(sql, ev.id, source, `Event updated (${changes.join(', ')})`);
    return { id: ev.id, slug: ev.slug };
  });
}

export async function deleteEvent(orgId, idOrSlug) {
  await ready();
  const ev = await ownedEvent(db(), orgId, idOrSlug);
  await db()`delete from events where id = ${ev.id}`;
}

export async function addChallenges(orgId, idOrSlug, list, source = 'app') {
  await ready();
  if (!Array.isArray(list) || !list.length) throw new UserError('Provide at least one challenge');
  list.forEach((c) => normChallenge(c));
  return db().begin(async (sql) => {
    const ev = await ownedEvent(sql, orgId, idOrSlug);
    const [{ n }] = await sql`select count(*)::int as n from challenges where event_id = ${ev.id}`;
    if (n + list.length > 40) throw new UserError('At most 40 challenges per event');
    const ids = await insertChallenges(sql, ev, list, source);
    await log(sql, ev.id, source, `Added ${ids.length} challenge${ids.length > 1 ? 's' : ''}: ${list.map((c) => c.title).join(', ')}`);
    return ids;
  });
}

export async function updateChallenge(orgId, chId, patch, source = 'app') {
  await ready();
  return db().begin(async (sql) => {
    const ch = await ownedChallenge(sql, orgId, chId);
    const c = normChallenge(patch, true);
    const fields = Object.keys(c);
    if (!fields.length) throw new UserError('Nothing to update');
    const set = {};
    for (const k of fields) if (k !== 'flag') set[k] = c[k];
    if (c.flag) {
      set.flag_hash = hashFlag(ch.flag_salt, c.flag);
      set.flag_format = flagFormat(c.flag);
    }
    if (set.points !== undefined || set.hint_cost !== undefined) {
      const pts = set.points ?? ch.points;
      set.hint_cost = Math.min(set.hint_cost ?? ch.hint_cost, pts);
    }
    if (Object.keys(set).length) await sql`update challenges set ${sql(set)}, updated_at = now() where id = ${ch.id}`;
    await log(sql, ch.event_id, source, `Edited "${set.title || ch.title}" (${fields.join(', ')})`);
    return { id: ch.id };
  });
}

export async function deleteChallenge(orgId, chId, source = 'app') {
  await ready();
  return db().begin(async (sql) => {
    const ch = await ownedChallenge(sql, orgId, chId);
    await sql`delete from challenges where id = ${ch.id}`;
    await log(sql, ch.event_id, source, `Deleted "${ch.title}"`);
  });
}

export async function moveChallenge(orgId, chId, dir) {
  await ready();
  return db().begin(async (sql) => {
    const ch = await ownedChallenge(sql, orgId, chId);
    const rows = await sql`select id from challenges where event_id = ${ch.event_id} order by position, created_at`;
    const ids = rows.map((r) => r.id);
    const i = ids.indexOf(ch.id);
    const j = dir === 'up' ? i - 1 : i + 1;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    for (let k = 0; k < ids.length; k++) await sql`update challenges set position = ${k} where id = ${ids[k]}`;
  });
}

async function scoreboard(sql, eventId, limit = 100) {
  const rows = await sql`
    select p.id, p.name,
      (coalesce(s.pts, 0) - coalesce(h.cost, 0))::int as score,
      coalesce(s.n, 0)::int as solves, s.last as last_solve
    from players p
    left join (select player_id, sum(points) as pts, count(*) as n, max(created_at) as last
               from solves where event_id = ${eventId} group by player_id) s on s.player_id = p.id
    left join (select hu.player_id, sum(hu.cost) as cost from hint_unlocks hu
               join challenges c on c.id = hu.challenge_id where c.event_id = ${eventId} group by hu.player_id) h on h.player_id = p.id
    where p.event_id = ${eventId}
    order by score desc, s.last asc nulls last, p.created_at asc
    limit ${limit}`;
  return rows.map((r, i) => ({ rank: i + 1, ...r }));
}

export async function getEventForOrganizer(orgId, idOrSlug) {
  await ready();
  const sql = db();
  const ev = await ownedEvent(sql, orgId, idOrSlug);
  const challenges = await sql`
    select c.id, c.title, c.category, c.difficulty, c.points, c.description, c.data, c.hint, c.hint_cost, c.flag_format, c.position, c.created_via, c.updated_at,
      (select count(*)::int from solves s where s.challenge_id = c.id) as solves,
      (select count(*)::int from attempts a where a.challenge_id = c.id and not a.correct) as wrong_attempts,
      (select count(*)::int from hint_unlocks h where h.challenge_id = c.id) as hints_used,
      (select p.name from solves s join players p on p.id = s.player_id where s.challenge_id = c.id order by s.created_at limit 1) as first_blood
    from challenges c where c.event_id = ${ev.id} order by c.position, c.created_at`;
  const [{ players }] = await sql`select count(*)::int as players from players where event_id = ${ev.id}`;
  const board = await scoreboard(sql, ev.id, 50);
  const activity = await sql`select source, message, created_at from activity where event_id = ${ev.id} order by created_at desc limit 25`;
  const { flag_salt, ...pub } = ev;
  return { event: { ...pub, status: effectiveStatus(ev) }, challenges, players, scoreboard: board, activity };
}

// ---------- player operations ----------

async function eventBySlug(sql, slug) {
  const [ev] = await sql`select * from events where slug = ${String(slug || '').toLowerCase()}`;
  if (!ev) throw new UserError('Event not found', 404);
  return ev;
}

async function playerByToken(sql, ev, token) {
  if (!token) return null;
  const [p] = await sql`select id, name from players where token = ${token} and event_id = ${ev.id}`;
  return p || null;
}

export async function publicState(slug, token) {
  await ready();
  const sql = db();
  const ev = await eventBySlug(sql, slug);
  const status = effectiveStatus(ev);
  const me = await playerByToken(sql, ev, token);
  let challenges = [];
  if (status !== 'draft') {
    challenges = await sql`
      select c.id, c.title, c.category, c.difficulty, c.points, c.description, c.data, c.flag_format,
        (c.hint <> '') as has_hint, c.hint_cost,
        case when hu.player_id is not null then c.hint else null end as hint,
        (ms.player_id is not null) as solved,
        (select count(*)::int from solves s where s.challenge_id = c.id) as solves,
        (select p.name from solves s join players p on p.id = s.player_id where s.challenge_id = c.id order by s.created_at limit 1) as first_blood
      from challenges c
      left join hint_unlocks hu on hu.challenge_id = c.id and hu.player_id = ${me?.id ?? ''}
      left join solves ms on ms.challenge_id = c.id and ms.player_id = ${me?.id ?? ''}
      where c.event_id = ${ev.id}
      order by c.position, c.created_at`;
  }
  const board = await scoreboard(sql, ev.id, 100);
  const mine = me ? board.find((r) => r.id === me.id) : null;
  const [{ players }] = await sql`select count(*)::int as players from players where event_id = ${ev.id}`;
  return {
    event: {
      slug: ev.slug,
      title: ev.title,
      description: ev.description,
      status,
      started_at: ev.started_at,
      ends_at: ev.ends_at,
      duration_minutes: ev.duration_minutes,
      players,
    },
    now: new Date().toISOString(),
    me: me ? { name: me.name, score: mine?.score ?? 0, rank: mine?.rank ?? null, solves: mine?.solves ?? 0 } : null,
    challenges,
    scoreboard: board.map(({ id, ...r }) => ({ ...r, me: me ? id === me.id : false })),
  };
}

export async function joinEvent(slug, rawName) {
  await ready();
  const sql = db();
  const ev = await eventBySlug(sql, slug);
  if (effectiveStatus(ev) === 'ended') throw new UserError('This event has ended');
  const name = str(rawName, 32).replace(/\s+/g, ' ').trim();
  if (name.length < 2) throw new UserError('Team name must be at least 2 characters');
  const token = crypto.randomBytes(24).toString('hex');
  try {
    await sql`insert into players (id, event_id, name, token) values (${rid('pl_')}, ${ev.id}, ${name}, ${token})`;
  } catch (e) {
    if (e.code === '23505') throw new UserError('That team name is taken');
    throw e;
  }
  return { token, name };
}

export async function submitFlag(slug, token, challengeId, flag) {
  await ready();
  return db().begin(async (sql) => {
    const ev = await eventBySlug(sql, slug);
    if (effectiveStatus(ev) !== 'live') throw new UserError('Submissions are closed - the event is not live');
    const me = await playerByToken(sql, ev, token);
    if (!me) throw new UserError('Join the event first', 401);
    const [ch] = await sql`select id, points, flag_hash, title from challenges where id = ${String(challengeId)} and event_id = ${ev.id}`;
    if (!ch) throw new UserError('Challenge not found', 404);
    const [already] = await sql`select 1 from solves where challenge_id = ${ch.id} and player_id = ${me.id}`;
    if (already) return { correct: true, already: true };
    const [recent] = await sql`select 1 from attempts where player_id = ${me.id} and challenge_id = ${ch.id}
                               and created_at > now() - interval '3 seconds'`;
    if (recent) throw new UserError('Slow down - wait a few seconds between attempts', 429);
    const given = str(flag, 300).trim();
    const correct = given.length > 0 && hashFlag(ev.flag_salt, given) === ch.flag_hash;
    await sql`insert into attempts (event_id, challenge_id, player_id, correct) values (${ev.id}, ${ch.id}, ${me.id}, ${correct})`;
    if (!correct) return { correct: false };
    const [{ n }] = await sql`select count(*)::int as n from solves where challenge_id = ${ch.id}`;
    await sql`insert into solves (event_id, challenge_id, player_id, points) values (${ev.id}, ${ch.id}, ${me.id}, ${ch.points})
              on conflict do nothing`;
    if (n === 0) await log(sql, ev.id, 'player', `First blood on "${ch.title}" by ${me.name}`);
    return { correct: true, first_blood: n === 0, points: ch.points };
  });
}

export async function unlockHint(slug, token, challengeId) {
  await ready();
  const sql = db();
  const ev = await eventBySlug(sql, slug);
  if (effectiveStatus(ev) !== 'live') throw new UserError('The event is not live');
  const me = await playerByToken(sql, ev, token);
  if (!me) throw new UserError('Join the event first', 401);
  const [ch] = await sql`select id, hint, hint_cost from challenges where id = ${String(challengeId)} and event_id = ${ev.id}`;
  if (!ch || !ch.hint) throw new UserError('No hint for this challenge', 404);
  await sql`insert into hint_unlocks (challenge_id, player_id, cost) values (${ch.id}, ${me.id}, ${ch.hint_cost}) on conflict do nothing`;
  return { hint: ch.hint };
}
