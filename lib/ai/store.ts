// SERVER ONLY. Where the anonymous counters live: Upstash Redis.
// Only counters, random IDs and dates are stored. Never resume or job-post text, never an IP.
import { Redis } from "@upstash/redis";

/*
  The few Redis commands the limits use. Upstash on Vercel; an in-memory copy
  on your laptop when the 2 settings are missing (and in tests).
  Every value is a string or number. "ttl" = seconds until Redis deletes the key.
*/
export type Store = {
  incr(key: string): Promise<number>;
  decr(key: string): Promise<number>;
  expire(key: string, ttl: number): Promise<unknown>;
  get(key: string): Promise<string | null>;
  // nx: only if the key doesn't exist yet. Returns true if it was written.
  set(key: string, value: string, ttl: number, nx?: boolean): Promise<boolean>;
  sadd(key: string, member: string): Promise<number>; // 1 = new member, 0 = already there
  srem(key: string, member: string): Promise<number>; // takes a member out of the set
  scard(key: string): Promise<number>; // how many members
  sismember(key: string, member: string): Promise<boolean>; // is it in the set?
  mget(keys: string[]): Promise<(string | null)[]>; // many values at once, in the same order
  // One page of the keys that match ("production:feedback:*"). Start with cursor "0"; "0" back = the end.
  scan(cursor: string, match: string): Promise<{ cursor: string; keys: string[] }>;
  del(key: string): Promise<unknown>;
  ping(): Promise<unknown>;
};

// Redis must answer within this time, or we treat it as down (fail open).
export const STORE_TIMEOUT_MS = 1500;

// The 2 secret settings. Vercel's Upstash integration names them KV_…; Upstash itself UPSTASH_….
// Only their names are read here; the values are never logged.
function settings() {
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url, token } : null;
}

function upstash(url: string, token: string): Store {
  // No automatic retries: one try, then our 1.5s limit decides. Values come back as plain strings.
  const redis = new Redis({ url, token, retry: { retries: 0 }, automaticDeserialization: false });
  return {
    incr: (key) => redis.incr(key),
    decr: (key) => redis.decr(key),
    expire: (key, ttl) => redis.expire(key, ttl),
    get: async (key) => {
      const value = await redis.get<string>(key);
      return value === null || value === undefined ? null : String(value);
    },
    set: async (key, value, ttl, nx) => (await (nx ? redis.set(key, value, { ex: ttl, nx: true }) : redis.set(key, value, { ex: ttl }))) === "OK",
    sadd: (key, member) => redis.sadd(key, member),
    srem: (key, member) => redis.srem(key, member),
    scard: (key) => redis.scard(key),
    sismember: async (key, member) => (await redis.sismember(key, member)) === 1,
    mget: async (keys) => (await redis.mget<unknown[]>(keys)).map((v) => (v === null || v === undefined ? null : String(v))),
    scan: async (cursor, match) => {
      const [next, keys] = await redis.scan(cursor, { match, count: 1000 });
      return { cursor: String(next), keys };
    },
    del: (key) => redis.del(key),
    ping: () => redis.ping(),
  };
}

/*
  In-memory copy with the same commands. For your laptop without the 2 settings,
  and for tests. Forgets everything when the server restarts. Never used on Vercel.
*/
export function memoryStore(now: () => number = Date.now): Store {
  const values = new Map<string, { v: string | Set<string>; until: number | null }>();
  const live = (key: string) => {
    const entry = values.get(key);
    if (entry && entry.until !== null && entry.until <= now()) values.delete(key);
    return values.get(key);
  };
  const add = (key: string, by: number) => {
    const entry = live(key);
    const n = Number(entry?.v ?? 0) + by;
    values.set(key, { v: String(n), until: entry?.until ?? null });
    return n;
  };
  return {
    incr: async (key) => add(key, 1),
    decr: async (key) => add(key, -1),
    expire: async (key, ttl) => {
      const entry = live(key);
      if (entry) entry.until = now() + ttl * 1000;
      return entry ? 1 : 0;
    },
    get: async (key) => {
      const v = live(key)?.v;
      return typeof v === "string" ? v : null;
    },
    set: async (key, value, ttl, nx) => {
      if (nx && live(key)) return false;
      values.set(key, { v: value, until: now() + ttl * 1000 });
      return true;
    },
    sadd: async (key, member) => {
      const entry = live(key);
      const set = entry?.v instanceof Set ? entry.v : new Set<string>();
      if (!entry) values.set(key, { v: set, until: null });
      if (set.has(member)) return 0;
      set.add(member);
      return 1;
    },
    srem: async (key, member) => {
      const v = live(key)?.v;
      return v instanceof Set && v.delete(member) ? 1 : 0;
    },
    scard: async (key) => {
      const v = live(key)?.v;
      return v instanceof Set ? v.size : 0;
    },
    sismember: async (key, member) => {
      const v = live(key)?.v;
      return v instanceof Set && v.has(member);
    },
    mget: async (keys) =>
      keys.map((key) => {
        const v = live(key)?.v;
        return typeof v === "string" ? v : null;
      }),
    // Everything in one page. Only "start*" patterns are used.
    scan: async (_cursor, match) => ({
      cursor: "0",
      keys: [...values.keys()].filter((key) => key.startsWith(match.replace(/\*$/, "")) && live(key)),
    }),
    del: async (key) => values.delete(key),
    ping: async () => "PONG",
  };
}

// One in-memory store per server process (laptop only).
let localStore: Store | null = null;
// Tests put a fake store here (see setStoreForTests).
let testStore: Store | null | undefined;

/*
  On Vercel without the 2 Upstash settings: there is NO database (never the
  pretend one, which would forget every count on each restart). Limits are
  "down" with the reason "not_configured", and checks fail open.
*/
export function notConfigured(): boolean {
  return testStore === undefined && !settings() && Boolean(process.env.VERCEL);
}

// "LIMITS_NOT_CONFIGURED" is logged once per server process, not on every check.
let notConfiguredLogged = false;
export function logNotConfigured() {
  if (notConfiguredLogged) return;
  notConfiguredLogged = true;
  console.warn("LIMITS_NOT_CONFIGURED");
}

/*
  Which store to use:
  - tests: the fake one
  - the 2 settings are there: Upstash
  - on Vercel without them: none (see notConfigured)
  - your laptop without them: the in-memory copy (laptop and tests only)
*/
export function getStore(): Store | null {
  if (testStore !== undefined) return testStore;
  const s = settings();
  if (s) return upstash(s.url, s.token);
  if (process.env.VERCEL) return null; // never the pretend database on Vercel
  localStore ??= memoryStore();
  return localStore;
}

// Tests only: use this store (null = "Redis is down"). undefined = back to normal.
// Also lets the "not configured" line be logged again.
export function setStoreForTests(store: Store | null | undefined) {
  testStore = store;
  notConfiguredLogged = false;
}

// Any store call, with the 1.5s limit. Throws if Redis is slow or fails.
export function withTimeout<T>(work: Promise<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("store timeout")), STORE_TIMEOUT_MS);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
