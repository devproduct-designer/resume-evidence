import Link from "next/link";
import Logo from "./Logo";
import Button from "./Button";

// Top bar: logo + product name, and "Start over" from S2 onwards.
// (prototype-v2 hides Start over on S1.)
type AppHeaderProps = {
  onStartOver?: () => void; // when given, the Start over button shows
};

export default function AppHeader({ onStartOver }: AppHeaderProps) {
  return (
    <header className="flex h-20 items-center justify-between border-b border-default px-6 sm:px-9">
      <Link href="/" className="flex items-center gap-4 rounded-sm">
        <Logo className="h-10 w-10 text-shown-accent" />
        <span className="text-2xl font-medium text-primary">REvidence</span>
      </Link>
      {onStartOver && (
        <Button variant="outline" onClick={onStartOver} aria-haspopup="dialog">
          Start over
        </Button>
      )}
    </header>
  );
}
