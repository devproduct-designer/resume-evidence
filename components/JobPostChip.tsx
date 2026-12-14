import { JobPostIcon, PencilIcon } from "./icons";

// Strip above step 2: "Job post added: <title>" with a pencil to go back and change it.
type JobPostChipProps = {
  title: string;
  onChange: () => void;
};

export default function JobPostChip({ title, onChange }: JobPostChipProps) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-default bg-surface p-3">
      {/* Job post icon tile (icon from docs/design/Jobpost icon.svg) */}
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-highlight text-secondary">
        <JobPostIcon className="h-5 w-5" />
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
        <PencilIcon className="h-5 w-5" />
      </button>
    </div>
  );
}
