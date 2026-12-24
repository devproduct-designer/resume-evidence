"use client";

import { Check, Copy, Star } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FeedbackItem } from "@/lib/admin/data";
import { longDate } from "./format";

const FIRST = 9; // three rows on desktop

export default function FeedbackCards({ items }: { items: FeedbackItem[] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {(all ? items : items.slice(0, FIRST)).map((item, i) => (
          <FeedbackCard key={i} item={item} />
        ))}
      </ul>
      {!all && items.length > FIRST && (
        <Button type="button" variant="outline" className="mt-6 self-center" onClick={() => setAll(true)}>
          Show all {items.length}
        </Button>
      )}
    </>
  );
}

// React shows the comment and email as plain text, so nothing a visitor typed can run here.
function FeedbackCard({ item }: { item: FeedbackItem }) {
  return (
    <li className="flex min-w-0 flex-col rounded-xl border border-border p-4 text-sm leading-6">
      <div className="flex items-center justify-between gap-4">
        <Stars rating={item.rating} />
        <Badge variant="outline" className={item.source === "own" ? "border-highlight-line bg-highlight text-success-strong" : ""}>
          {item.source === "own" ? "Own resume" : "Sample"}
        </Badge>
      </div>
      {item.comment ? (
        <p className="mt-3 whitespace-pre-line break-words text-foreground">{item.comment}</p>
      ) : (
        <p className="mt-3 text-muted-foreground">No comment</p>
      )}
      <div className="mt-auto pt-4">
        {item.email && <Email address={item.email} />}
        <p className="text-muted-foreground">{longDate(item.date)}</p>
      </div>
    </li>
  );
}

function Stars({ rating }: { rating: number }) {
  return (
    <p className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} aria-hidden="true" className={`size-4 ${star <= rating ? "fill-chart-downloads text-chart-downloads" : "text-not-shown"}`} />
      ))}
      <span className="ml-1 font-medium text-foreground">
        {rating}
        <span className="sr-only"> out of 5</span>
      </span>
    </p>
  );
}

function Email({ address }: { address: string }) {
  const [state, setState] = useState<"" | "copied" | "failed">("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(address);
      setState("copied");
    } catch {
      setState("failed");
    }
    setTimeout(() => setState(""), 2000);
  }
  return (
    <div className="mb-1 flex items-center justify-between gap-3">
      <span className="min-w-0 break-all text-foreground">{address}</span>
      <span className="flex shrink-0 items-center gap-2">
        <span role="status" className="text-xs text-success-strong">
          {state === "copied" ? "Copied" : state === "failed" ? "Couldn't copy" : ""}
        </span>
        <Button type="button" variant="outline" size="icon-sm" aria-label="Copy email" title="Copy email" onClick={copy}>
          {state === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        </Button>
      </span>
    </div>
  );
}
