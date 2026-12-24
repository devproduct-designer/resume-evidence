import type { ReactNode } from "react";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import RetryButton from "./RetryButton";

// One card of the dashboard: a title, a line under it, and the content.
export default function Block({ title, note, action, className = "", children }: { title: string; note?: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <Card className={`enter-panel h-full shadow-card min-w-0 gap-6 rounded-2xl py-6 ${className}`}>
      <CardHeader className="gap-1 px-4 sm:px-6">
        <CardTitle className="text-lg font-medium leading-6">
          <h2>{title}</h2>
        </CardTitle>
        {note && <CardDescription className="leading-5">{note}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className="flex min-w-0 flex-1 flex-col px-4 sm:px-6">{children}</CardContent>
    </Card>
  );
}

export function Empty({ children = "No data in this range yet" }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-40 flex-1 items-center justify-center rounded-xl bg-muted px-4 text-center text-sm leading-6 text-muted-foreground">
      <p>{children}</p>
    </div>
  );
}

export function LoadError() {
  return (
    <div role="alert" className="flex min-h-40 flex-1 flex-col items-center justify-center gap-4 rounded-xl bg-muted px-4 text-center">
      <p className="text-sm text-foreground">Couldn&apos;t load data. Try again.</p>
      <RetryButton />
    </div>
  );
}
