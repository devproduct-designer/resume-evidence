"use client";

import { ChevronDown, LogOut, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

// The pill that says which site's numbers these are, and switches between them.
export function EnvironmentMenu({ options }: { options: { name: string; href: string; on: boolean }[] }) {
  const current = options.find((option) => option.on)?.name;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="rounded-full" aria-label={`${current}: change which site's numbers you see`}>
          {current}
          <ChevronDown aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        {options.map(({ name, href, on }) => (
          <DropdownMenuItem key={name} asChild className="min-h-11 cursor-pointer rounded-lg px-3 sm:min-h-9">
            <Link href={href} prefetch={false} aria-current={on ? "page" : undefined}>
              {name}
              {on && <span className="ml-auto text-success">✓</span>}
            </Link>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function RefreshButton() {
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      aria-label={busy ? "Refreshing" : "Refresh"}
      title="Refresh"
      onClick={() => !busy && start(() => router.refresh())}
    >
      <RefreshCw aria-hidden="true" className={busy ? "motion-safe:animate-spin" : ""} />
    </Button>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState(false);
  async function signOut() {
    setError(false);
    try {
      const res = await fetch("/api/admin/logout", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      if (!res.ok) throw new Error();
      router.refresh(); // the server now shows the password page here
    } catch {
      setError(true);
    }
  }
  return (
    <>
      <Button type="button" variant="ghost" size="sm" onClick={signOut} title="Sign out" className="max-sm:px-2">
        <LogOut aria-hidden="true" />
        {/* Mobile: the icon only */}
        <span className="sr-only sm:not-sr-only">Sign out</span>
      </Button>
      <span role="alert" className="text-sm text-error-strong empty:hidden">
        {error ? "Couldn't sign out. Try again." : ""}
      </span>
    </>
  );
}
