import type { Ref } from "react";
import { READY } from "./s6Copy";

/*
  "Your resume is ready" band at the top of S6 and S7 (JPG 6a–7):
  a soft green wash that fades into the page, the big title, one line under it.
  The title gets keyboard focus when the screen changes (headingRef).
*/
export default function ReadyHero({ subtitle, headingRef }: { subtitle: string; headingRef?: Ref<HTMLHeadingElement> }) {
  return (
    <div className="bg-gradient-to-b from-highlight to-page px-4 pb-10 pt-10 text-center sm:pb-12 sm:pt-11">
      <h1 ref={headingRef} tabIndex={-1} className="text-[34px] font-medium leading-tight text-primary focus:outline-none sm:text-[46px]">
        {READY.titleBefore}
        {/* Green text uses text/success (CLAUDE.md): #16A34A is too light for text */}
        <span className="text-success">{READY.titleGreen}</span>
      </h1>
      <p className="mt-2 text-lg text-secondary sm:text-[22px]">{subtitle}</p>
    </div>
  );
}
