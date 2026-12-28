import type { CSSProperties, ReactNode } from "react";

/*
  Pieces that repeat on the case study page (/case-study).
  Their look is in case-study.css. All the text is in page.tsx.
*/

// Puts values into the CSS as variables. Example: cssVars({ x: "93%" }) → style="--x:93%"
export function cssVars(values: Record<string, string>): CSSProperties {
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [`--${name}`, value])) as CSSProperties;
}

type SectionProps = {
  id: string;
  chapter: string; // which menu link is marked while you read it (SectionMenu.tsx)
  opens?: boolean; // true = first section of its chapter: dark line on top
  wide?: boolean; // true = heading on top, evidence over the full width
  label?: string;
  title: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
};

/*
  The one layout every section uses.
  Left: the section name, heading and short intro (the claim). Right: the screenshots, numbers and text (the proof).
  On a laptop the left side stays in view while the proof scrolls past it.
*/
export function Section({ id, chapter, opens, wide, label, title, lead, children }: SectionProps) {
  const className = ["sec", opens && "opens", wide && "wide"].filter(Boolean).join(" ");
  return (
    <section id={id} data-ch={chapter} className={className}>
      <header className="claim">
        <div>
          {label && <p className="lab">{label}</p>}
          <h2>{title}</h2>
        </div>
        {lead && <div className="lead">{lead}</div>}
      </header>
      <div className="proof">{children}</div>
    </section>
  );
}

// The green arrow between two things. Decoration only, so screen readers skip it.
export function Arrow({ down = false }: { down?: boolean }) {
  if (down) {
    return (
      <svg className="arrow down" viewBox="0 0 16 48" aria-hidden="true">
        <circle cx="8" cy="4" r="4" />
        <path d="M8 4V45M1.5 37L8 45L14.5 37" />
      </svg>
    );
  }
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

// A numbered point on a screenshot. x and y say where, from the top left corner.
export type DotPlace = { x: string; y: string };

export function Dot({ number, x, y }: DotPlace & { number: number }) {
  return (
    <span className="dot" style={cssVars({ x, y })} aria-hidden="true">
      {number}
    </span>
  );
}

// A big number with its explanation next to it.
export function Stat({ value, children }: { value: string; children: ReactNode }) {
  return (
    <li className="stat">
      <strong>{value}</strong>
      <div>{children}</div>
    </li>
  );
}

// "I decided / Result": the same strip, in the same place, at the end of a decision.
export function Outcome({ items }: { items: { title: string; text: string }[] }) {
  return (
    <div className="outcome">
      {items.map(({ title, text }) => (
        <div key={title}>
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}

// One edge-case screenshot with its name. `level` keeps the heading order right for screen readers.
export function State({
  level: Heading,
  title,
  text,
  ...picture
}: PictureProps & { level: "h3" | "h4"; title: string; text: string }) {
  return (
    <li>
      <Frame>
        <Picture {...picture} />
      </Frame>
      <Heading>{title}</Heading>
      <p>{text}</p>
    </li>
  );
}

// The versions of one idea, from first try to final, joined by a line.
export function Versions({ title, items }: { title: string; items: { name: string; title: string; text: string }[] }) {
  return (
    <div>
      <h3>{title}</h3>
      <ol className="ladder">
        {items.map((item, i) => (
          <li key={item.name} className={i === items.length - 1 ? "final" : undefined}>
            <span>{item.name}</span>
            <h4>{item.title}</h4>
            <p>{item.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

type StepProps = {
  number: number;
  title: string;
  question: string;
  main?: boolean; // true = the main screen of the tool: full width, notes above it
  screen: PictureProps & { dots: DotPlace[] };
  phoneScreens: (PictureProps & { dots: DotPlace[] })[];
  notes: { title: string; text: string; laptopOnly?: boolean }[]; // laptopOnly: the phone screenshots don't show it
  caption?: string;
};

/*
  One step: number, title, Riya's question and the notes on the left, the screenshot on the right.
  The numbers on the screenshot match the numbers of the notes.
  Narrower than 900px: the phone screenshots replace the laptop one.
*/
export function Step({
  number,
  title,
  question,
  main,
  screen,
  phoneScreens,
  notes,
  caption = "Real app, demo mode, sample data.",
}: StepProps) {
  // The points count on across the phone screenshots: 1 on the first, 2 on the second
  const firstDot = (screenIndex: number) =>
    1 + phoneScreens.slice(0, screenIndex).reduce((total, phone) => total + phone.dots.length, 0);
  const { dots, ...picture } = screen;

  return (
    <article className={main ? "step main" : "step"}>
      <div className="stephead">
        <span className="stepn" aria-hidden="true">
          {number}
        </span>
        <h3>{title}</h3>
        <p>
          <b>Riya’s question here:</b> {question}
        </p>
      </div>
      <figure className="shot">
        <Frame className="desk">
          <div className="bar" aria-hidden="true">
            <i />
            <i />
            <i />
            <span>proofline-airesume.vercel.app</span>
          </div>
          <div className="screen">
            <Picture {...picture} />
            {dots.map((dot, i) => (
              <Dot key={i} number={i + 1} {...dot} />
            ))}
          </div>
        </Frame>
        <div className="mob">
          {phoneScreens.map(({ dots: phoneDots, ...phone }, screenIndex) => (
            <Frame key={phone.file}>
              <Picture {...phone} />
              {phoneDots.map((dot, i) => (
                <Dot key={i} number={firstDot(screenIndex) + i} {...dot} />
              ))}
            </Frame>
          ))}
        </div>
        <figcaption>{caption}</figcaption>
      </figure>
      <ol className="notes">
        {notes.map((note) => (
          <li key={note.title} className={note.laptopOnly ? "laptop" : undefined}>
            <b>{note.title}</b>
            <span>{note.text}</span>
          </li>
        ))}
      </ol>
    </article>
  );
}
