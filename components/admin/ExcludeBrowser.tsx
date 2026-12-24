"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Button from "@/components/Button";

// Marks this browser, so its next checks aren't counted (/api/admin/exclude).
export default function ExcludeBrowser({ excluded }: { excluded: boolean }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const on = excluded || done;

  async function exclude() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/exclude", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{}",
      });
      if (res.status === 401) return router.refresh(); // signed out after 8 hours: back to the password page
      if (!res.ok) throw new Error();
      setDone(true);
    } catch {
      setError("Couldn't exclude this browser. Try again.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-4">
      {/* Always on the page, so screen readers hear the change */}
      <p role="status" className="font-medium text-primary empty:hidden">
        {on ? "This browser is excluded" : ""}
      </p>
      {!on && (
        <Button variant="outline" onClick={exclude}>
          {busy ? "Excluding…" : "Exclude this browser"}
        </Button>
      )}
      <p role="alert" className="mt-2 text-sm text-error empty:hidden">
        {error}
      </p>
    </div>
  );
}
