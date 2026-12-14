import type { ReactNode } from "react";
import Logo from "./Logo";

// One line "said" by the app: small green robot + grey text.
// Used in S2 and S3 (e.g. "Check this text. I'll match only what's here").
type BotLineProps = {
  children: ReactNode;
  className?: string;
};

export default function BotLine({ children, className = "" }: BotLineProps) {
  return (
    <p className={`flex items-center gap-2 text-base text-secondary ${className}`}>
      <Logo className="h-5 w-5 shrink-0 text-shown-accent" />
      <span>{children}</span>
    </p>
  );
}
