import Link from "next/link";
import Logo from "./Logo";

// Top bar: logo + product name. "Start over" comes later
// (in prototype-v2 it only shows after S1).
export default function AppHeader() {
  return (
    <header className="flex h-20 items-center justify-between border-b border-default px-6 sm:px-9">
      <Link href="/" className="flex items-center gap-4 rounded-sm">
        <Logo className="h-10 w-10 text-shown-accent" />
        <span className="text-2xl font-medium text-primary">REvidence</span>
      </Link>
    </header>
  );
}
