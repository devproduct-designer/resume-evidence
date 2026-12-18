import type { ReactNode, Ref } from "react";
import Logo from "./Logo";

// White card used for both S1 steps:
// small green robot tile, heading, one line of help text, then the content.
type StepCardProps = {
  title: string;
  description: string;
  headingRef?: Ref<HTMLHeadingElement>;
  children: ReactNode;
};

export default function StepCard({
  title,
  description,
  headingRef,
  children,
}: StepCardProps) {
  return (
    <section className="rounded-2xl border border-default bg-surface p-6">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-highlight">
        <Logo className="h-5 w-5 text-shown-accent" />
      </div>

      {/* tabIndex={-1} lets us move keyboard focus here when the step changes */}
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mt-4 text-xl sm:mt-5 font-semibold tracking-tight text-primary focus:outline-none"
      >
        {title}
      </h1>
      <p className="mt-1 text-sm leading-5 text-secondary sm:text-[13px]">{description}</p>

      {children}
    </section>
  );
}
