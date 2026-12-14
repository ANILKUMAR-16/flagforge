// Minimal, dependency-free MCP server (Streamable HTTP transport, JSON responses, stateless).
// FlagForge contains no AI: Claude (on the customer's own plan) designs challenges and calls these tools.
import {
  CATEGORIES, DIFFICULTIES, UserError, listEvents, createEvent, updateEvent, addChallenges,
  updateChallenge, deleteChallenge, getEventForOrganizer,
} from './core';

const SUPPORTED = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];

const INSTRUCTIONS = `FlagForge hosts live Capture-The-Flag (CTF) security events. You design the challenges; FlagForge stores them, gives players a join link, checks flags, tracks hints and runs a live scoreboard.
Design rules for challenges:
- Every challenge must be solvable OFFLINE using only its description and "data" field (ciphertext, logs, code, hex dumps, etc). There is no per-challenge server.
- Put the puzzle material in "data" (shown to players in a monospace copy box) and the story/instructions in "description".
- Always give the exact flag (e.g. flag{...}). Flags are hashed on save and can never be read back, so double-check that the data really decodes to the flag. Matching is exact and case-sensitive after trimming spaces.
- Good beginner categories: crypto (caesar, base64, xor, vigenere), forensics (log analysis), reverse (small JS/Python checkers), misc (encodings), osint-style reasoning from given text.
- Hints are optional and cost points when players unlock them.
After creating an event, give the user the organizer link (to review/edit) and the player link. Events start as drafts; set status to "live" only when the user asks to start.`;

const challengeSchema = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short, fun challenge name' },
    category: { type: 'string', enum: CATEGORIES },
    difficulty: { type: 'string', enum: DIFFICULTIES },
    points: { type: 'integer', minimum: 10, maximum: 2000, description: 'Defaults: easy 100, medium 200, hard 350' },
    description: { type: 'string', description: 'Story + what the player must do. Plain text.' },
    data: { type: 'string', description: 'Puzzle material shown in a monospace box: ciphertext, log lines, code, hex...' },
    hint: { type: 'string', description: 'Optional hint, unlocked for a point cost' },
    hint_cost: { type: 'integer', minimum: 0, description: 'Points deducted when the hint is unlocked' },
    flag: { type: 'string', description: 'The exact accepted answer, e.g. flag{some_text}' },
  },
  required: ['title', 'description', 'flag'],
};

const TOOLS = [
  {
    name: 'list_events',
    title: 'List CTF events',
    description: 'List all CTF events owned by this organizer, with status, players and links.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'create_event',
    title: 'Create CTF event',
    description: 'Create a new CTF event (as a draft) with a full set of challenges. Returns organizer and player links.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string', description: 'Shown to players on the event page: theme, rules, prizes.' },
        duration_minutes: { type: 'integer', minimum: 10, description: 'How long the event runs once started. Default 120.' },
        challenges: { type: 'array', items: challengeSchema, maxItems: 40 },
      },
      required: ['title', 'challenges'],
    },
  },
  {
    name: 'get_event',
    title: 'Get event details and results',
    description: 'Get an event with its challenges (flags are never returned), per-challenge stats (solves, wrong attempts, hints used, first blood), the scoreboard and recent activity. Use it to review an event or analyse how players did.',
    inputSchema: { type: 'object', properties: { event_id: { type: 'string', description: 'Event id (ev_...) or its short code' } }, required: ['event_id'] },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'add_challenges',
    title: 'Add challenges',
    description: 'Add one or more new challenges to an existing event.',
    inputSchema: {
      type: 'object',
      properties: { event_id: { type: 'string' }, challenges: { type: 'array', items: challengeSchema, minItems: 1, maxItems: 40 } },
      required: ['event_id', 'challenges'],
    },
  },
  {
    name: 'update_challenge',
    title: 'Update a challenge',
    description: 'Change fields of one challenge. Only the fields you pass are changed. Pass "flag" only to replace the flag.',
    inputSchema: {
      type: 'object',
      properties: { challenge_id: { type: 'string' }, ...challengeSchema.properties },
      required: ['challenge_id'],
    },
  },
  {
    name: 'delete_challenge',
    title: 'Delete a challenge',
    description: 'Permanently delete one challenge (and its solves).',
    inputSchema: { type: 'object', properties: { challenge_id: { type: 'string' } }, required: ['challenge_id'] },
    annotations: { destructiveHint: true },
  },
  {
    name: 'update_event',
    title: 'Update event / start or end it',
    description: 'Edit an event\'s title, description or duration, or change its status: "live" starts the clock and opens submissions, "ended" closes it, "draft" resets it to unpublished.',
    inputSchema: {
      type: 'object',
      properties: {
        event_id: { type: 'string' },
        title: { type: 'string' },
        description: { type: 'string' },
        duration_minutes: { type: 'integer', minimum: 10 },
        status: { type: 'string', enum: ['draft', 'live', 'ended'] },
      },
      required: ['event_id'],
    },
  },
];

const links = (base, ev) => `Organizer (review & edit): ${base}/dashboard/events/${ev.id}\nPlayer join link: ${base}/play/${ev.slug}\nProjector scoreboard: ${base}/play/${ev.slug}/board`;

async function callTool(org, base, name, a = {}) {
  switch (name) {
    case 'list_events': {
      const evs = await listEvents(org.id);
      if (!evs.length) return 'No events yet. Use create_event to make one.';
      return evs
        .map((e) => `• ${e.title} [${e.status}] id=${e.id} code=${e.slug} — ${e.challenge_count} challenges, ${e.player_count} players, ${e.solve_count} solves\n  ${base}/dashboard/events/${e.id}`)
        .join('\n');
    }
    case 'create_event': {
      const ev = await createEvent(org.id, a, 'claude');
      return `Created "${a.title}" (draft) with ${(a.challenges || []).length} challenges. id=${ev.id}\n${links(base, ev)}\nThe organizer can now review and edit everything in FlagForge, then start the event.`;
    }
    case 'get_event': {
      const d = await getEventForOrganizer(org.id, a.event_id);
      return JSON.stringify(
        {
          event: { ...d.event, organizer_url: `${base}/dashboard/events/${d.event.id}`, player_url: `${base}/play/${d.event.slug}` },
          players: d.players,
          challenges: d.challenges.map(({ updated_at, position, ...c }) => c),
          scoreboard: d.scoreboard.slice(0, 20).map(({ id, ...r }) => r),
          recent_activity: d.activity.slice(0, 10),
        },
        null,
        1,
      );
    }
    case 'add_challenges': {
      const ids = await addChallenges(org.id, a.event_id, a.challenges, 'claude');
      return `Added ${ids.length} challenge(s): ${ids.join(', ')}`;
    }
    case 'update_challenge': {
      const { challenge_id, ...patch } = a;
      await updateChallenge(org.id, challenge_id, patch, 'claude');
      return `Updated challenge ${challenge_id} (${Object.keys(patch).join(', ')}).`;
    }
    case 'delete_challenge':
      await deleteChallenge(org.id, a.challenge_id, 'claude');
      return `Deleted challenge ${a.challenge_id}.`;
    case 'update_event': {
      const { event_id, ...patch } = a;
      const ev = await updateEvent(org.id, event_id, patch, 'claude');
      return `Event updated (${Object.keys(patch).join(', ')}).\n${links(base, ev)}`;
    }
    default:
      throw new RpcError(-32602, `Unknown tool: ${name}`);
  }
}

class RpcError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

async function handleMessage(org, base, msg) {
  const { method, params = {} } = msg;
  switch (method) {
    case 'initialize': {
      const v = SUPPORTED.includes(params.protocolVersion) ? params.protocolVersion : SUPPORTED[0];
      return {
        protocolVersion: v,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'flagforge', title: 'FlagForge', version: '1.0.0' },
        instructions: INSTRUCTIONS,
      };
    }
    case 'ping':
      return {};
    case 'tools/list':
      return { tools: TOOLS };
    case 'tools/call': {
      try {
        const text = await callTool(org, base, params.name, params.arguments || {});
        return { content: [{ type: 'text', text }] };
      } catch (e) {
        if (e instanceof RpcError) throw e;
        const message = e instanceof UserError ? e.message : 'Internal error';
        if (!(e instanceof UserError)) console.error(e);
        return { content: [{ type: 'text', text: `Error: ${message}` }], isError: true };
      }
    }
    case 'resources/list':
      return { resources: [] };
    case 'prompts/list':
      return { prompts: [] };
    default:
      throw new RpcError(-32601, `Method not found: ${method}`);
  }
}

export async function handleRpc(org, base, payload) {
  const batch = Array.isArray(payload);
  const msgs = batch ? payload : [payload];
  const out = [];
  for (const m of msgs) {
    if (!m || typeof m !== 'object' || m.jsonrpc !== '2.0') {
      out.push({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } });
      continue;
    }
    if (m.id === undefined || m.id === null || !m.method) continue; // notification or response: nothing to send
    try {
      out.push({ jsonrpc: '2.0', id: m.id, result: await handleMessage(org, base, m) });
    } catch (e) {
      out.push({ jsonrpc: '2.0', id: m.id, error: { code: e.code || -32603, message: e.message || 'Internal error' } });
    }
  }
  if (!out.length) return null;
  return batch ? out : out[0];
}
