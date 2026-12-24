// SERVER ONLY. Browsers left out of the anonymous counts (Dev's own devices).
// {env}:admin:excluded = a set of random browser IDs (rev_did). Set from /admin.
// The free-check limits still count these browsers: only the metrics skip them.
import { getStore, withTimeout, type Store } from "./store";

export function excludedKey(env = process.env.VERCEL_ENV || "development"): string {
  return `${env}:admin:excluded`;
}

export function isExcluded(store: Pick<Store, "sismember">, deviceId: string): Promise<boolean> {
  return withTimeout(store.sismember(excludedKey(), deviceId));
}

// Throws when the database is down, so /admin never says "excluded" when it isn't.
export async function excludeDevice(deviceId: string): Promise<void> {
  const store = getStore();
  if (!store) throw new Error("no store");
  await withTimeout(store.sadd(excludedKey(), deviceId));
}
