// Small line icons. They use "currentColor", so set the colour with a text-* class.
// All are decorative (aria-hidden): the button around them carries the label.

type IconProps = { className?: string };

// From docs/design/Jobpost icon.svg (Figma export), same path.
export function JobPostIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M20.2968 15.457H17.5664C16.4014 15.457 15.457 16.4014 15.457 17.5664V20.2969M15.457 20.2969H7.22401C6.29022 20.2968 5.39468 19.9259 4.73436 19.2656C4.0741 18.6053 3.70316 17.7098 3.70312 16.776V7.22405C3.70316 6.29025 4.0741 5.39471 4.73436 4.73439C5.39468 4.07413 6.29022 3.70319 7.22401 3.70316H16.7759C17.7097 3.70319 18.6053 4.07413 19.2656 4.73439C19.9259 5.39471 20.2968 6.29025 20.2968 7.22405V15.457C20.2968 16.3424 19.9451 17.1915 19.319 17.8176L17.8176 19.3191C17.1915 19.9451 16.3424 20.2969 15.457 20.2969ZM7.85155 16.1484H12M7.85155 7.85158H16.1484M7.85155 12H16.1484"
        stroke="currentColor"
        strokeWidth="2"
        strokeMiterlimit="10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function PencilIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" />
      <path d="M14.5 5.5l3 3" />
    </svg>
  );
}

// Circle with a "?" (used next to explanations)
export function QuestionIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.4" />
      <circle cx="12" cy="16.8" r="0.6" fill="currentColor" />
    </svg>
  );
}

// Square in a circle (Stop checking)
export function StopIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

// Down arrow (View all). Turn it with "rotate-180" for "up".
export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

// X (close the board sheet)
export function CloseIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

// Circular arrow (Try again)
export function RetryIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M4 12a8 8 0 1 0 2.5-5.8" />
      <path d="M4 4v4.5h4.5" />
    </svg>
  );
}

// Tick from Figma 6a: a bold, filled tick (thick short stroke, long stroke that tapers).
// The same tick everywhere: S3 finished steps, S6 new lines, S8 "PDF downloaded".
export function CheckIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth="1"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M2.5 12.2 6.3 10.1 9.9 14.6 20.6 4.2 21.6 5.3 10.3 19.8Z" />
    </svg>
  );
}

// Arrow pointing left (mobile "back", JPG M5)
export function ArrowLeftIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

// "i" in a circle (more info)
export function InfoIcon({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="7.8" r="0.6" fill="currentColor" />
    </svg>
  );
}
