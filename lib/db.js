import postgres from 'postgres';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { seedChallenges } from './seed';

// One pool per server instance (re-used across hot reloads and warm lambdas).
function makeClient() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set. Add your Postgres connection string (e.g. from Neon) to the environment.');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  return postgres(url, {
    max: 5,
    idle_timeout: 20,
    connect_timeout: 15,
    prepare: false, // safe with poolers like Neon / PgBouncer
    ssl: local ? false : 'require',
    onnotice: () => {},
  });
}

const g = globalThis;
export function db() {
  if (!g.__ffsql) g.__ffsql = makeClient();
  return g.__ffsql;
}

const SCHEMA = `
create table if not exists organizers (
  id text primary key,
  email text unique not null,
  name text not null,
  password_hash text not null,
  api_key text unique not null,
  created_at timestamptz not null default now()
);
create table if not exists events (
  id text primary key,
  organizer_id text not null references organizers(id) on delete cascade,
  slug text unique not null,
  title text not null,
  description text not null default '',
  duration_minutes int not null default 120,
  status text not null default 'draft',
  started_at timestamptz,
  ends_at timestamptz,
  flag_salt text not null,
  created_via text not null default 'app',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists challenges (
  id text primary key,
  event_id text not null references events(id) on delete cascade,
  title text not null,
  category text not null default 'misc',
  difficulty text not null default 'easy',
  points int not null default 100,
  description text not null default '',
  data text not null default '',
  hint text not null default '',
  hint_cost int not null default 0,
  flag_hash text not null,
  flag_format text not null default 'flag{...}',
  position int not null default 0,
  created_via text not null default 'app',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists players (
  id text primary key,
  event_id text not null references events(id) on delete cascade,
  name text not null,
  token text unique not null,
  created_at timestamptz not null default now(),
  unique (event_id, name)
);
create table if not exists solves (
  id bigserial primary key,
  event_id text not null references events(id) on delete cascade,
  challenge_id text not null references challenges(id) on delete cascade,
  player_id text not null references players(id) on delete cascade,
  points int not null,
  created_at timestamptz not null default now(),
  unique (challenge_id, player_id)
);
create table if not exists attempts (
  id bigserial primary key,
  event_id text not null references events(id) on delete cascade,
  challenge_id text not null references challenges(id) on delete cascade,
  player_id text not null references players(id) on delete cascade,
  correct boolean not null,
  created_at timestamptz not null default now()
);
create index if not exists attempts_lookup on attempts (player_id, challenge_id, created_at desc);
create table if not exists hint_unlocks (
  challenge_id text not null references challenges(id) on delete cascade,
  player_id text not null references players(id) on delete cascade,
  cost int not null,
  created_at timestamptz not null default now(),
  primary key (challenge_id, player_id)
);
create table if not exists activity (
  id bigserial primary key,
  event_id text not null references events(id) on delete cascade,
  source text not null,
  message text not null,
  created_at timestamptz not null default now()
);
create index if not exists activity_event on activity (event_id, created_at desc);
`;

export const rid = (prefix) => prefix + crypto.randomBytes(8).toString('hex');
export const newApiKey = () => 'ffk_' + crypto.randomBytes(18).toString('hex');
export function newSlug() {
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  const b = crypto.randomBytes(6);
  return Array.from(b, (x) => abc[x % abc.length]).join('');
}
export const hashFlag = (salt, flag) =>
  crypto.createHash('sha256').update(salt + ':' + String(flag).trim()).digest('hex');

// Creates tables on first use and seeds a demo account so a fresh deploy works with zero manual steps.
export function ready() {
  if (!g.__ffready) {
    g.__ffready = (async () => {
      const sql = db();
      await sql.begin(async (tx) => {
        await tx`select pg_advisory_xact_lock(7243911)`;
        await tx.unsafe(SCHEMA);
        const [{ n }] = await tx`select count(*)::int as n from organizers`;
        if (n === 0) await seedDemo(tx);
      });
    })().catch((e) => {
      g.__ffready = null;
      throw e;
    });
  }
  return g.__ffready;
}

async function seedDemo(tx) {
  const orgId = rid('org_');
  const email = (process.env.DEMO_EMAIL || 'demo@flagforge.dev').toLowerCase();
  const pass = process.env.DEMO_PASSWORD || 'demo1234';
  const key = process.env.DEMO_MCP_KEY || newApiKey();
  await tx`insert into organizers (id, email, name, password_hash, api_key)
           values (${orgId}, ${email}, ${'Demo Organizer'}, ${bcrypt.hashSync(pass, 10)}, ${key})`;

  const evId = rid('ev_');
  const salt = crypto.randomBytes(16).toString('hex');
  const slug = process.env.DEMO_EVENT_SLUG || 'warmup';
  await tx`insert into events (id, organizer_id, slug, title, description, duration_minutes, status, started_at, ends_at, flag_salt, created_via)
           values (${evId}, ${orgId}, ${slug}, ${'Security Club Warm-up CTF'},
                   ${'Five beginner challenges to warm up. Join with a team name, solve challenges, submit flags. Hints cost points - use them wisely.'},
                   ${43200}, ${'live'}, now(), now() + interval '30 days', ${salt}, ${'claude'})`;
  let pos = 0;
  for (const c of seedChallenges()) {
    await tx`insert into challenges (id, event_id, title, category, difficulty, points, description, data, hint, hint_cost, flag_hash, flag_format, position, created_via)
             values (${rid('ch_')}, ${evId}, ${c.title}, ${c.category}, ${c.difficulty}, ${c.points}, ${c.description}, ${c.data}, ${c.hint}, ${c.hint_cost},
                     ${hashFlag(salt, c.flag)}, ${'flag{...}'}, ${pos++}, ${'claude'})`;
  }
  await tx`insert into activity (event_id, source, message) values (${evId}, ${'claude'}, ${'Event created with 5 challenges via MCP'})`;
}
