import type { CSSProperties, ReactNode } from "react";

/*
  Small pieces that repeat on the case study page (/case-study).
  Their look is in case-study.css. All the text is in page.tsx.
*/

// Puts numbers into the CSS as variables. Example: cssVars({ x: "93%" }) → style="--x:93%"
export function cssVars(values: Record<string, string>): CSSProperties {
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [`--${name}`, value])) as CSSProperties;
}

// The green arrow between two things. Decoration only, so screen readers skip it.
export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 64 16" aria-hidden="true">
      <circle cx="4" cy="8" r="4" />
      <path d="M4 8H61M53 1.5L61 8L53 14.5" />
    </svg>
  );
}

type PictureProps = {
  file: string; // file name in public/case-study
  width: number;
  height: number;
  alt: string;
  first?: boolean; // true = load straight away (cover). Everything else loads when you scroll near it.
};

// One image, served exactly as exported. Width and height keep its space, so nothing jumps.
export function Picture({ file, width, height, alt, first = false }: PictureProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the images are already sized and compressed
    <img
      src={`/case-study/${file}`}
      width={width}
      height={height}
      alt={alt}
      loading={first ? undefined : "lazy"}
      fetchPriority={first ? "high" : undefined}
    />
  );
}

// The dark outline around every screenshot.
export function Frame({ className = "", children }: { className?: string; children: ReactNode }) {
  return <div className={`frame ${className}`.trim()}>{children}</div>;
}

// A numbered dot on a screenshot. x and y say where, from the top left corner.
export type DotPlace = { x: string; y: string };

export function Dot({ number, x, y }: DotPlace & { number: number }) {
  return (
    <span className="dot" style={cssVars({ x, y })} aria-hidden="true">
      {number}
    </span>
  );
}

type Note = {
  side: "l" | "r" | "t" | "b"; // which side of the screenshot the note sits on
  x: string; // the point the arrow touches, 0 to 1 across the screenshot
  y: string; // and 0 to 1 down
  title: string;
  text: string;
  laptopOnly?: boolean; // true = no numbered point on small screens (the phone screenshots don't show it)
};

type StepProps = {
  number: number;
  title: string;
  question: string;
  room?: "has-b" | "has-t"; // extra space for a note below or above the screenshot
  screenWidth: string;
  ratio: string; // screenshot height ÷ width, used for the length of the arrows
  screen: PictureProps;
  phoneScreens: (PictureProps & { dots: DotPlace[] })[];
  notes: Note[];
  caption?: string;
};

/*
  One step: big number, title, Riya's question, then the screenshot with notes.
  Wider than 1100px: desktop screenshot + arrows.
  1100px and below: phone screenshot + numbered dots, and the notes become a numbered list.
*/
export function Step({
  number,
  title,
  question,
  room,
  screenWidth,
  ratio,
  screen,
  phoneScreens,
  notes,
  caption = "Real app, demo mode, sample data.",
}: StepProps) {
  // The dots count on across the phone screenshots: 1 on the first, 2 and 3 on the second
  const firstDot = (screenIndex: number) =>
    1 + phoneScreens.slice(0, screenIndex).reduce((total, phone) => total + phone.dots.length, 0);

  return (
    <article className="step">
      <div className="steph">
        <span className="stepn" aria-hidden="true">
          {number}
        </span>
        <div>
          <h3>{title}</h3>
          <p className="ask">
            <b>Riya’s question here:</b> {question}
          </p>
        </div>
      </div>
      <figure className={room ? `ann ${room}` : "ann"} style={cssVars({ w: screenWidth, ar: ratio })}>
        <div className="stagebox">
          <Frame className="desk">
            <div className="bar" aria-hidden="true">
              <i />
              <i />
              <i />
              <span>proofline-airesume.vercel.app</span>
            </div>
            <div className="shot">
              <Picture {...screen} />
            </div>
          </Frame>
          <div className="mob">
            {phoneScreens.map(({ dots, ...phone }, screenIndex) => (
              <Frame key={phone.file}>
                <Picture {...phone} />
                {dots.map((dot, i) => (
                  <Dot key={i} number={firstDot(screenIndex) + i} {...dot} />
                ))}
              </Frame>
            ))}
          </div>
          <ol className="notes">
            {notes.map((note) => (
              <li
                key={note.title}
                className={`n n-${note.side}${note.laptopOnly ? " n-sync" : ""}`}
                style={cssVars({ x: note.x, y: note.y })}
              >
                <b>{note.title}</b>
                <span>{note.text}</span>
              </li>
            ))}
          </ol>
        </div>
        <figcaption>{caption}</figcaption>
      </figure>
    </article>
  );
}
