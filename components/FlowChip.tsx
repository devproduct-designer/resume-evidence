import { PencilIcon } from "./icons";

// Strip at the top of S2/S3: "Job post added + Riya_Sharma_Original.pdf" + pencil.
// The pencil stops checking and lets the person change the job post or resume
// in place, on this same screen.
type FlowChipProps = {
  resumeLabel: string; // PDF name, or "Resume text" when pasted
  onEdit: () => void;
};

export default function FlowChip({ resumeLabel, onEdit }: FlowChipProps) {
  return (
    <div className="ml-auto flex w-full max-w-[500px] items-center gap-3 rounded-lg border border-default bg-surface py-1.5 pl-3 pr-1.5">
      <p className="min-w-0 flex-1 truncate text-base text-primary">
        Job post added + {resumeLabel}
      </p>
      {/* Icon-only button: aria-label for screen readers + visible tooltip */}
      <div className="group relative shrink-0">
        <button
          type="button"
          onClick={onEdit}
          aria-label="Change job post or resume"
          className="flex h-8 w-8 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary"
        >
          <PencilIcon className="h-5 w-5" />
        </button>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-full z-10 mt-1 hidden whitespace-nowrap rounded-md bg-action px-2 py-1 text-sm text-white shadow-md group-focus-within:block group-hover:block"
        >
          Change job post or resume
        </span>
      </div>
    </div>
  );
}
