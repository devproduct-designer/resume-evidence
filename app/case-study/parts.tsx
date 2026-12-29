/*
  Small pieces that repeat on the case study page (/case-study).
  Their look is in case-study.css. All the text is in page.tsx.
*/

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

// The three dots on top of an app screenshot. Decoration only.
export function WindowBar() {
  return (
    <div className="bar" aria-hidden="true">
      <i />
      <i />
      <i />
    </div>
  );
}

// An empty layer. ConnectorLines.tsx draws the green lines into it on laptops.
export function Lines() {
  return <svg className="lines" aria-hidden="true" />;
}

// Small screens only: replaces a line between two stacked cards.
export function DownArrow() {
  return (
    <svg
      className="dv"
      style={{ display: "none" }}
      viewBox="0 0 44 56"
      fill="none"
      stroke="#0DB46B"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 4V50M13 42l9 9 9-9" />
    </svg>
  );
}
