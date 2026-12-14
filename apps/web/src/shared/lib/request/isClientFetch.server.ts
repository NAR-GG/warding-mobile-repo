import 'server-only';

import { headers } from 'next/headers';

export async function isClientFetch(): Promise<boolean> {
  const h = await headers();
  return h.get('sec-fetch-dest') === 'empty';
}
