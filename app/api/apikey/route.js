import { db, newApiKey } from '@/lib/db';
import { handle, requireOrg } from '@/lib/http';

export const POST = handle(async () => {
  const org = await requireOrg();
  const key = newApiKey();
  await db()`update organizers set api_key = ${key} where id = ${org.id}`;
  return { api_key: key };
});
