import { organizerByKey, baseUrl } from '@/lib/auth';
import { handleRpc } from '@/lib/mcp';

export const dynamic = 'force-dynamic';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version',
};

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', ...CORS } });

export async function POST(req, { params }) {
  const { key } = await params;
  const org = await organizerByKey(key);
  if (!org) return json({ jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Invalid FlagForge connector URL. Copy it again from your dashboard.' } }, 401);
  let payload;
  try {
    payload = await req.json();
  } catch {
    return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
  }
  const result = await handleRpc(org, await baseUrl(), payload);
  if (result === null) return new Response(null, { status: 202, headers: CORS });
  return json(result);
}

// This server does not open server-to-client streams.
export async function GET() {
  return new Response('FlagForge MCP endpoint. Add this URL to Claude as a custom connector.', {
    status: 405,
    headers: { Allow: 'POST', ...CORS },
  });
}

export async function DELETE() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function OPTIONS() {
  return new Response(null, { status: 204, headers: CORS });
}
