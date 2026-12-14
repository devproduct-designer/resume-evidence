import { PencilIcon } from "./icons";

// Strip at the top of S2/S3: "Job post added + Riya_Sharma_Original.pdf" + pencil.
// The pencil goes back to the resume step so the user can change their inputs.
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
      <button
        type="button"
        onClick={onEdit}
        aria-label="Change job post or resume"
        title="Change"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-secondary hover:bg-subtle hover:text-primary"
      >
        <PencilIcon className="h-5 w-5" />
      </button>
    </div>
  );
}
