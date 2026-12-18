import type { Ref } from "react";
import { READY } from "./s6Copy";

/*
  "Your resume is ready" band at the top of S6 and S7 (JPG 6a–7):
  a green wash that fades into the page, the big title, one line under it.
  Wash: status/shown-accent at 20% (#D1ECDB on the page, the colour measured in
  Figma 6a–8b; Dev 18 Dec), fading to the page by 85% of the band's height.
  The title gets keyboard focus when the screen changes (headingRef).
*/
export default function ReadyHero({ subtitle, headingRef }: { subtitle: string; headingRef?: Ref<HTMLHeadingElement> }) {
  return (
    <div className="bg-gradient-to-b from-shown-accent/20 to-page to-85% px-4 pb-8 pt-8 text-center sm:pb-12 sm:pt-11">
      <h1 ref={headingRef} tabIndex={-1} className="text-balance text-[28px] font-medium leading-[34px] text-primary focus:outline-none sm:text-[46px] sm:leading-tight">
        {READY.titleBefore}
        {/* Green text uses text/success (CLAUDE.md): #16A34A is too light for text */}
        <span className="text-success">{READY.titleGreen}</span>
      </h1>
      <p className="mt-2 text-balance text-lg text-secondary sm:text-[22px]">{subtitle}</p>
    </div>
  );
}
