import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/product";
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
    // Mobile: 64px high, 32px logo, 20px name (Dev 18 Dec). Desktop: 80px, 40px, 24px (Figma).
    <header className="flex h-16 items-center justify-between gap-4 border-b border-default px-4 sm:h-20 sm:px-9">
      <Link href="/" className="flex items-center gap-3 rounded-sm sm:gap-4">
        <Logo className="h-8 w-8 text-shown-accent sm:h-10 sm:w-10" />
        <span className="text-xl font-medium text-primary sm:text-2xl">{PRODUCT_NAME}</span>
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
