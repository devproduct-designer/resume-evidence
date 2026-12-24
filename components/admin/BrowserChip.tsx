"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Props = { excluded: boolean; thisSite: string };

// In the header: is this browser left out of the counts? A click explains it and changes it.
export default function BrowserChip({ excluded, thisSite }: Props) {
  const [on, setOn] = useState(excluded);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className={`rounded-full ${on ? "border-highlight-line bg-highlight text-success-strong hover:bg-highlight hover:text-success-strong" : ""}`}>
          {on ? "This browser is excluded ✓" : "Exclude this browser"}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" aria-label="This browser" className="w-80 max-w-[calc(100vw-2rem)]">
        <ExcludePanel excluded={on} onChange={setOn} thisSite={thisSite} />
      </PopoverContent>
    </Popover>
  );
}

// Leaves this browser out of the counts, or counts it again (/api/admin/exclude).
export function ExcludePanel({ excluded, onChange, thisSite }: Props & { onChange: (excluded: boolean) => void }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function change() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/exclude", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ excluded: !excluded }),
      });
      if (res.status === 401) return router.refresh(); // signed out after 8 hours: back to the password page
      if (!res.ok) throw new Error();
      onChange(!excluded);
    } catch {
      setError(excluded ? "Couldn't change this. The browser is still excluded. Try again." : "Couldn't exclude this browser. Try again.");
    }
    setBusy(false);
  }

  return (
    <div className="text-sm leading-5">
      <p role="status" className="font-medium text-foreground">
        {excluded ? "This browser is excluded" : "This browser is counted"}
      </p>
      <p className="mt-2 text-muted-foreground">
        {excluded ? "New checks and downloads from it are not counted." : "Exclude it if it's yours, so your own checks and downloads aren't counted from now on."} Past counts don&apos;t change. The free-check limit still applies. If
        you clear your cookies, exclude it again.
      </p>
      {thisSite !== "production" && (
        <p className="mt-2 text-foreground">
          You&apos;re on the {thisSite} site, so this changes only the {thisSite} counts. For production, open /admin on the live site.
        </p>
      )}
      {/* One button with two labels, so keyboard focus stays on it after a click */}
      <Button type="button" variant="outline" onClick={change} className="mt-4 w-full">
        {busy ? "Saving…" : excluded ? "Count this browser again" : "Exclude this browser"}
      </Button>
      <p role="alert" className="mt-2 text-error-strong empty:hidden">
        {error}
      </p>
    </div>
  );
}
