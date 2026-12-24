import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import AdminDashboard, { AdminMessage } from "@/components/admin/AdminDashboard";
import AdminLogin from "@/components/admin/AdminLogin";
import AppHeader from "@/components/AppHeader";
import { ADMIN_COOKIE, adminConfigured, isSignedIn } from "@/lib/admin/auth";
import { environmentFrom, rangeFrom, readDashboard, type Environment, type Range } from "@/lib/admin/data";
import { deviceFrom } from "@/lib/ai/checks";
import { isExcluded } from "@/lib/ai/excluded";
import { getStore } from "@/lib/ai/store";

// Private page for Dev. Search engines: don't list it, don't follow its links.
// Never add /admin to a sitemap or robots.txt (that file is public and would point to it).
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <AppHeader />
      <main id="main" className="flex flex-1 justify-center px-4 py-8 sm:px-9 sm:py-12">
        {/* Everything below depends on the visitor's cookie, so it's made fresh for each visit. */}
        <Suspense fallback={<p className="text-sm text-secondary">Loading…</p>}>
          <AdminGate searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

// The door: nothing is read from the database before the session is checked.
async function AdminGate({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await connection(); // from here on: per visit, never at build (the setting, the clock, the numbers)
  const session = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!adminConfigured()) return <AdminMessage title="Not configured" />;
  if (!isSignedIn(session)) return <AdminLogin />;

  const query = await searchParams;
  const env = environmentFrom(query.env);
  const range = rangeFrom(query.range);
  const device = deviceFrom({ headers: await headers() });
  const loaded = await load(env, range, device.id);
  if (!loaded) return <AdminMessage title="Couldn't read the counts" text="The database didn't answer. Reload the page to try again." />;
  return (
    <AdminDashboard
      env={env}
      range={range}
      data={loaded.data}
      excluded={!device.isNew && loaded.excluded}
      thisSite={environmentFrom(process.env.VERCEL_ENV || "development")}
    />
  );
}

async function load(env: Environment, range: Range, deviceId: string) {
  const store = getStore();
  if (!store) return null;
  try {
    const [data, excluded] = await Promise.all([readDashboard(store, env, range), isExcluded(store, deviceId)]);
    return { data, excluded };
  } catch {
    console.warn("ADMIN_DB_DOWN");
    return null;
  }
}
