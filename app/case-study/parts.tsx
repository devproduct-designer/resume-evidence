import type { CSSProperties, ReactNode } from "react";

/*
  Pieces that repeat on the case study page (/case-study).
  Their look is in case-study.css. All the text is in page.tsx.

  Layout words used in class names:
    g      a row on the page grid (12 columns, or 8 inside the right side of a section)
    s4     this block is 4 columns wide on a laptop (s3, s5, s6 … work the same way)
*/

// Puts values into the CSS as variables. Example: cssVars({ x: "93%" }) → style="--x:93%"
export function cssVars(values: Record<string, string>): CSSProperties {
  return Object.fromEntries(Object.entries(values).map(([name, value]) => [`--${name}`, value])) as CSSProperties;
}

type SectionProps = {
  id: string;
  chapter: string; // which menu link is marked while you read it (SectionMenu.tsx)
  wide?: boolean; // true = heading on top, content over the full width
  mixed?: boolean; // true = regular heading with the key words in bold (<b>), instead of the green highlight
  label?: string;
  title: ReactNode;
  lead?: ReactNode;
  after?: ReactNode; // content that breaks out of the right side and takes the full width
  children: ReactNode;
};

/*
  Left: the section name, heading and one clear sentence (the claim). Right: the proof.
  On a laptop the left side stays in view while the proof scrolls past it.
*/
export function Section({ id, chapter, wide, mixed, label, title, lead, after, children }: SectionProps) {
  return (
    <section id={id} data-ch={chapter} className={wide ? "sec wide" : "sec"}>
      <header className="claim">
        {label && <p className="lab">{label}</p>}
        <h2 className={mixed ? "mixed" : undefined}>{title}</h2>
        {lead && <div className="lead">{lead}</div>}
      </header>
      <div className="proof g">{children}</div>
      {after && <div className="after g">{after}</div>}
    </section>
  );
}

/*
  The green arrow. Used only where one thing leads to another.
  It fills the gap between the two things, so it always touches both.
  "turn" points right on a laptop and down on a phone, where the two things sit under each other.
  Screen readers skip it: the text around it says the same.
*/
export function Arrow({ to = "right" }: { to?: "right" | "down" | "turn" }) {
  return <span className={`arrow ${to}`} aria-hidden="true" />;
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

// A numbered point on a screenshot. x and y say where, from the top left corner.
export type DotPlace = { x: string; y: string };

function Dots({ places, from = 1 }: { places: DotPlace[]; from?: number }) {
  return places.map(({ x, y }, i) => (
    <span key={i} className="dot" style={cssVars({ x, y })} aria-hidden="true">
      {from + i}
    </span>
  ));
}

type ShotProps = PictureProps & { dots?: DotPlace[]; firstDot?: number; className?: string };

// A part of a screen: soft shadow, hairline edge. The same edge as Browser and Phone.
export function Shot({ dots = [], firstDot, className = "", ...picture }: ShotProps) {
  return (
    <div className={`frame ${className}`.trim()}>
      <Picture {...picture} />
      <Dots places={dots} from={firstDot} />
    </div>
  );
}

// A whole laptop screen, with a quiet browser bar on top.
export function Browser({ dots = [], ...picture }: ShotProps) {
  return (
    <div className="frame browser">
      <div className="bar" aria-hidden="true">
        <i />
        <i />
        <i />
        <span>proofline-airesume.vercel.app</span>
      </div>
      <div className="screen">
        <Picture {...picture} />
        <Dots places={dots} />
      </div>
    </div>
  );
}

// A whole phone screen.
export function Phone({ file, alt, first }: { file: string; alt: string; first?: boolean }) {
  return (
    <div className="frame phone">
      <Picture file={file} width={390} height={800} alt={alt} first={first} />
    </div>
  );
}

// The numbered list that belongs to the numbers on a screenshot.
export type Note = { title: string; text?: string; laptopOnly?: boolean }; // laptopOnly: the phone screenshots don't show it

export function Notes({ items, across = false }: { items: Note[]; across?: boolean }) {
  return (
    <ol className={across ? "notes g" : "notes"}>
      {items.map(({ title, text, laptopOnly }) => (
        <li key={title} className={laptopOnly ? "laptop" : undefined}>
          <b>{title}</b>
          {text && <span>{text}</span>}
        </li>
      ))}
    </ol>
  );
}

// "I decided / Result": the same two columns at the end of a decision.
export function Outcome({ items }: { items: { title: string; text: string }[] }) {
  return (
    <div className="outcome g">
      {items.map(({ title, text }) => (
        <div key={title} className="s4">
          <h3>{title}</h3>
          <p>{text}</p>
        </div>
      ))}
    </div>
  );
}

// A closed part for secondary detail. <details> is built into the browser: it works with the keyboard by itself.
export function More({ title = "More detail", children }: { title?: string; children: ReactNode }) {
  return (
    <details className="more">
      <summary>{title}</summary>
      <div className="g">{children}</div>
    </details>
  );
}

// One edge-case screenshot with its name. `level` keeps the heading order right for screen readers.
// crop: how much of the picture to show, in pixels from the top. The rest is empty background.
export type StateItem = { file: string; title: string; text: string; alt: string; crop?: number };

export function State({ level: Heading, file, title, text, alt, crop = 316 }: StateItem & { level: "h3" | "h4" }) {
  return (
    <li style={cssVars({ crop: String(crop) })}>
      <Shot file={file} width={390} height={316} alt={alt} />
      <Heading>{title}</Heading>
      <p>{text}</p>
    </li>
  );
}

// The versions of one idea. The green line starts at the first try and its arrow points to the final one.
export function Versions({ title, items }: { title: string; items: { name: string; title: string; text: string }[] }) {
  return (
    <div className="s4">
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
  screen: ShotProps;
  wholeScreen?: boolean; // true = a full laptop screen over the whole width, with the notes above it
  phoneScreens: (PictureProps & { dots: DotPlace[] })[];
  notes: Note[];
  caption?: string;
};

/*
  One step: number, title, Riya's question and the notes, next to the screenshot.
  The numbers on the screenshot match the numbers of the notes.
  Narrower than 900px: the phone screenshots replace the laptop one.
*/
export function Step({
  number,
  title,
  question,
  screen,
  wholeScreen,
  phoneScreens,
  notes,
  caption = "Real app, demo mode, sample data.",
}: StepProps) {
  // The points count on across the phone screenshots: 1 on the first, 2 on the second
  const firstDot = (screenIndex: number) =>
    1 + phoneScreens.slice(0, screenIndex).reduce((total, phone) => total + phone.dots.length, 0);

  return (
    <article className={wholeScreen ? "step whole" : "step"}>
      <div className="steptext">
        <div className="stephead">
          <span className="stepn" aria-hidden="true">
            {number}
          </span>
          <h3>{title}</h3>
          <p>
            <b>Riya’s question here:</b> {question}
          </p>
        </div>
        <Notes items={notes} />
      </div>
      <figure>
        <div className="desk">{wholeScreen ? <Browser {...screen} /> : <Shot {...screen} />}</div>
        <div className="mob">
          {phoneScreens.map((phone, i) => (
            <Shot key={phone.file} {...phone} firstDot={firstDot(i)} />
          ))}
        </div>
        <figcaption>{caption}</figcaption>
      </figure>
    </article>
  );
}
