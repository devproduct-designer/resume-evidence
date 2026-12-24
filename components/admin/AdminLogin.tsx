"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MESSAGES: Record<string, string> = {
  wrong: "Wrong password.",
  locked: "Too many wrong tries. Try again in 15 minutes.",
  down: "Couldn't check the password: the database didn't answer. Try again.",
};
const OTHER = "Something went wrong. Try again.";

// The password page of /admin. The check itself happens on the server (/api/admin/login).
export default function AdminLogin() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const password = inputRef.current?.value ?? "";
    if (!password) return fail("Enter the password.");
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const answer = await res.json();
      if (answer.ok) return router.refresh(); // the server now shows the dashboard here
      fail(MESSAGES[answer.error] ?? OTHER);
    } catch {
      fail(OTHER);
    }
  }
  function fail(message: string) {
    setBusy(false);
    setError(message);
    inputRef.current?.focus();
  }

  return (
    // method="post": even before the page's script loads, the password can never end up in the address bar
    <form method="post" action="/api/admin/login" onSubmit={onSubmit} noValidate className="w-full max-w-[400px]">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-medium leading-8">
            <h1>Admin</h1>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Label htmlFor="admin-password">Password</Label>
          <Input
            ref={inputRef}
            id="admin-password"
            name="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={error ? true : undefined}
            aria-describedby="admin-password-error"
            className="mt-2 h-11"
          />
          <p id="admin-password-error" role="alert" className="mt-2 text-sm text-destructive empty:hidden">
            {error}
          </p>
          <Button type="submit" className="mt-4 h-11 w-full sm:h-9">
            {busy ? "Checking…" : "Sign in"}
          </Button>
        </CardContent>
      </Card>
    </form>
  );
}
