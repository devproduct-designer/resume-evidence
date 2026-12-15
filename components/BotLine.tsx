import type { ReactNode, Ref } from "react";
import Logo from "./Logo";

// One line "said" by the app: small green robot + grey text.
// Used in S2 and S3 (e.g. "Check this text. I'll match only what's here").
type BotLineProps = {
  children: ReactNode;
  className?: string;
  // S3 only: leave an empty spot where the moving bot icon will sit,
  // instead of drawing a second icon here.
  iconSlotRef?: Ref<HTMLSpanElement>;
};

export default function BotLine({ children, className = "", iconSlotRef }: BotLineProps) {
  return (
    <p className={`flex items-center gap-2 text-base text-secondary ${className}`}>
      {iconSlotRef ? (
        <span ref={iconSlotRef} className="h-5 w-5 shrink-0" />
      ) : (
        <Logo className="h-5 w-5 shrink-0 text-shown-accent" />
      )}
      <span>{children}</span>
    </p>
  );
}
