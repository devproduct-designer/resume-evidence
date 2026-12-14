// Strip above step 2: "Job post added: <title>" with a pencil to go back and change it.
type JobPostChipProps = {
  title: string;
  onChange: () => void;
};

export default function JobPostChip({ title, onChange }: JobPostChipProps) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-default bg-surface p-3">
      {/* Document icon tile */}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-highlight text-secondary">
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="4" y="3" width="16" height="18" rx="3" />
          <path d="M8 8h8M8 12h8M8 16h5" />
        </svg>
      </div>

      <p className="flex-1 text-sm leading-5 text-primary">
        Job post added: <strong className="font-semibold">{title}</strong>
      </p>

      {/* Icon-only button: needs aria-label (for screen readers) and title (tooltip) */}
      <button
        type="button"
        onClick={onChange}
        aria-label="Change job post"
        title="Change"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-secondary hover:bg-subtle hover:text-primary"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z" />
          <path d="M14.5 5.5l3 3" />
        </svg>
      </button>
    </div>
  );
}
