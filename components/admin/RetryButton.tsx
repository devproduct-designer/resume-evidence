"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";

// Reads everything again. The page stays as it is until the answer is there.
export default function RetryButton() {
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <Button type="button" variant="outline" onClick={() => !busy && start(() => router.refresh())}>
      {busy ? "Loading…" : "Try again"}
    </Button>
  );
}
