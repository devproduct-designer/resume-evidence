"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

// Leaves this browser out of the counts, or counts it again (/api/admin/exclude).
export default function ExcludeBrowser({ excluded }: { excluded: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(excluded);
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
        body: JSON.stringify({ excluded: !on }),
      });
      if (res.status === 401) return router.refresh(); // signed out after 8 hours: back to the password page
      if (!res.ok) throw new Error();
      setOn(!on);
    } catch {
      setError(on ? "Couldn't change this. The browser is still excluded. Try again." : "Couldn't exclude this browser. Try again.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-4">
      {/* Always on the page, so screen readers hear the change */}
      <p role="status" className="mb-3 text-sm font-medium text-foreground empty:hidden">
        {on ? "This browser is excluded" : ""}
      </p>
      {/* One button with two labels, so keyboard focus stays on it after a click */}
      <Button type="button" variant="outline" onClick={change}>
        {busy ? "Saving…" : on ? "Count this browser again" : "Exclude this browser"}
      </Button>
      <p role="alert" className="mt-2 text-sm text-destructive empty:hidden">
        {error}
      </p>
    </div>
  );
}
