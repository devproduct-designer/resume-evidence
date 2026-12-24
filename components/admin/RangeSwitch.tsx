"use client";

import Link, { useLinkStatus } from "next/link";
import { Button } from "@/components/ui/button";

// The date range. Links, so the choice is in the address and Back works.
export default function RangeSwitch({ options }: { options: { name: string; href: string; on: boolean }[] }) {
  return (
    <nav aria-label="Date range" className="grid w-full grid-cols-3 gap-1 rounded-xl border border-border bg-card p-1 sm:flex sm:w-fit">
      {options.map(({ name, href, on }) => (
        <Button key={name} asChild size="sm" variant={on ? "default" : "ghost"} className="h-10 rounded-lg first:col-span-3 sm:h-8">
          <Link href={href} prefetch={false} scroll={false} aria-current={on ? "page" : undefined}>
            <Name>{name}</Name>
          </Link>
        </Button>
      ))}
    </nav>
  );
}

// Fades a little while the new numbers are on their way.
function Name({ children }: { children: string }) {
  const { pending } = useLinkStatus();
  return <span className={pending ? "opacity-60" : ""}>{children}</span>;
}
