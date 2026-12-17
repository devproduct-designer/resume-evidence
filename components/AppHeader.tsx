import Link from "next/link";
import Logo from "./Logo";
import Button from "./Button";
import { IM_DONE } from "./s4Copy";

// Top bar: logo + product name, "Start over" from S2 onwards
// (prototype-v2 hides Start over on S1), and on S4 the green "I'm done, build my resume".
type AppHeaderProps = {
  onStartOver?: () => void; // when given, the Start over button shows
  onDone?: () => void; // when given, "I'm done, build my resume" shows (JPG 3a)
};

export default function AppHeader({ onStartOver, onDone }: AppHeaderProps) {
  return (
    <header className="flex h-20 items-center justify-between gap-4 border-b border-default px-6 sm:px-9">
      <Link href="/" className="flex items-center gap-4 rounded-sm">
        <Logo className="h-10 w-10 text-shown-accent" />
        <span className="text-2xl font-medium text-primary">REvidence</span>
      </Link>
      <div className="flex items-center gap-4">
        {/* Desktop only (≥1024px, same as the two-column layout). On smaller screens
            it's a text link in the chat for now (Dev decides the final place after testing). */}
        {onDone && (
          <Button variant="confirm" onClick={onDone} className="hidden lg:block">
            {IM_DONE}
          </Button>
        )}
        {onStartOver && (
          <Button variant="outline" onClick={onStartOver} aria-haspopup="dialog">
            Start over
          </Button>
        )}
      </div>
    </header>
  );
}
