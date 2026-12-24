import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import AdminDashboard, { address, AdminMessage, DashboardSkeleton } from "@/components/admin/AdminDashboard";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminLogin from "@/components/admin/AdminLogin";
import BrowserChip from "@/components/admin/BrowserChip";
import { dateRange, indiaTime, longDate } from "@/components/admin/format";
import { RefreshButton } from "@/components/admin/HeaderActions";
import RangeSwitch from "@/components/admin/RangeSwitch";
import AppHeader from "@/components/AppHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_COOKIE, adminConfigured, isSignedIn } from "@/lib/admin/auth";
import { environmentFrom, ENVIRONMENTS, readFeedback, readNumbers, type Environment } from "@/lib/admin/data";
import { LAUNCH_DATE, rangeDates, rangeFrom, RANGES, type Range } from "@/lib/admin/ranges";
import { deviceFrom } from "@/lib/ai/checks";
import { isExcluded } from "@/lib/ai/excluded";
import { getStore, type Store } from "@/lib/ai/store";

// Private page for Dev. Search engines: don't list it, don't follow its links.
// Never add /admin to a sitemap or robots.txt (that file is public and would point to it).
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

const ENV_NAMES: Record<Environment, string> = { production: "Production", preview: "Preview", development: "Development" };
const RANGE_NAMES: Record<Range, string> = { launch: `Since launch (${longDate(LAUNCH_DATE)})`, "7d": "Last 7 days", "30d": "Last 30 days", all: "All time" };

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    // Everything depends on the visitor's cookie, so it's made fresh for each visit.
    // The fallback says nothing about what's behind the door.
    <Suspense fallback={<main id="main" className="flex-1" aria-busy="true" />}>
      <AdminGate searchParams={searchParams} />
    </Suspense>
  );
}

// The door: nothing is read from the database before the session is checked.
async function AdminGate({ searchParams }: Pick<PageProps<"/admin">, "searchParams">) {
  await connection(); // from here on: per visit, never at build (the setting, the clock, the numbers)
  const session = (await cookies()).get(ADMIN_COOKIE)?.value;
  if (!adminConfigured()) return <Door><AdminMessage title="Not configured" /></Door>;
  if (!isSignedIn(session)) return <Door><AdminLogin /></Door>;

  const query = await searchParams;
  const env = environmentFrom(query.env);
  const range = rangeFrom(query.range);
  const device = deviceFrom({ headers: await headers() });
  const loading = load(env, range, device.isNew ? null : device.id);
  const dates = rangeDates(range);

  return (
    <>
      <AdminHeader
        environments={ENVIRONMENTS.map((name) => ({ name: ENV_NAMES[name], href: address(name, range), on: name === env }))}
        status={
          <Suspense fallback={<Skeleton className="h-8 w-72 rounded-full" />}>
            <Status loading={loading} />
          </Suspense>
        }
      />
      <main id="main" className="flex-1 px-4 py-6 sm:px-9 sm:py-8">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 sm:gap-8">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <RangeSwitch options={RANGES.map((name) => ({ name: RANGE_NAMES[name], href: address(env, name), on: name === range }))} />
            <p className="text-sm text-muted-foreground">{dateRange(dates[0], dates[dates.length - 1], true)}, India time</p>
          </div>
          <Suspense fallback={<DashboardSkeleton />}>
            <Dashboard env={env} range={range} loading={loading} />
          </Suspense>
        </div>
      </main>
    </>
  );
}

// The password page and "Not configured" keep the normal header.
function Door({ children }: { children: ReactNode }) {
  return (
    <>
      <AppHeader />
      <main id="main" className="flex flex-1 justify-center px-4 py-8 sm:px-9 sm:py-12">
        {children}
      </main>
    </>
  );
}

type Loaded = Awaited<ReturnType<typeof load>>;

async function Status({ loading }: { loading: Promise<Loaded> }) {
  const { excluded, at } = await loading;
  return (
    <>
      {excluded === null ? (
        <p className="text-sm text-muted-foreground">Couldn&apos;t check this browser</p>
      ) : (
        <BrowserChip excluded={excluded} thisSite={environmentFrom(process.env.VERCEL_ENV || "development")} />
      )}
      <div className="flex items-center gap-2">
        <p className="text-sm tabular-nums whitespace-nowrap text-muted-foreground">
          {/* Mobile: only the time, next to the refresh button */}
          <span className="max-sm:sr-only">Updated </span>
          {indiaTime(at)}
        </p>
        <RefreshButton />
      </div>
    </>
  );
}

async function Dashboard({ env, range, loading }: { env: Environment; range: Range; loading: Promise<Loaded> }) {
  const { numbers, feedback } = await loading;
  return <AdminDashboard env={env} range={range} numbers={numbers} feedback={feedback} />;
}

// Three separate reads: if one fails (null), the others still show.
async function load(env: Environment, range: Range, deviceId: string | null) {
  const store = getStore();
  const now = Date.now();
  const read = async <T,>(job: (store: Store) => Promise<T>): Promise<T | null> => {
    try {
      return store ? await job(store) : null;
    } catch {
      console.warn("ADMIN_DB_DOWN");
      return null;
    }
  };
  const [numbers, feedback, excluded] = await Promise.all([
    read((db) => readNumbers(db, env, range, now)),
    read((db) => readFeedback(db, env, range, now)),
    read(async (db) => deviceId !== null && (await isExcluded(db, deviceId))),
  ]);
  return { numbers, feedback, excluded, at: now };
}
