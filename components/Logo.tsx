// The Proofline robot icon, drawn as SVG.
// It uses "currentColor", so its colour comes from the text colour class
// you give it (for example text-shown-accent for green).
// This is a close copy of the Figma logo. Swap in the exported SVG later if needed.

type LogoProps = {
  className?: string;
};

export default function Logo({ className }: LogoProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Antenna */}
      <path d="M10 2.5v2.5" />
      {/* Head, with a gap at the bottom right for the sparkle */}
      <path d="M14 18H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v4" />
      {/* Mouth corner */}
      <path d="M6 18l-1.5 2.5" />
      {/* Eyes */}
      <circle cx="8.5" cy="10.5" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="13.5" cy="10.5" r="1.1" fill="currentColor" stroke="none" />
      {/* Sparkle */}
      <path
        d="M19 14.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"
        fill="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}
