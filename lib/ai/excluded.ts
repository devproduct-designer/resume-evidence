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

// true: leave this browser out from now on. false: count it again from now on.
// Throws when the database is down, so /admin never shows a state that wasn't saved.
export async function setExcluded(deviceId: string, excluded: boolean): Promise<void> {
  const store = getStore();
  if (!store) throw new Error("no store");
  await withTimeout(excluded ? store.sadd(excludedKey(), deviceId) : store.srem(excludedKey(), deviceId));
}
