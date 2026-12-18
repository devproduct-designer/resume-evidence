// Thin green bar at the top: half full on step 1, full on step 2.
type ProgressBarProps = {
  step: number;
  totalSteps: number;
};

export default function ProgressBar({ step, totalSteps }: ProgressBarProps) {
  const percent = (step / totalSteps) * 100;

  return (
    <div
      role="progressbar"
      aria-label={`Step ${step} of ${totalSteps}`}
      aria-valuemin={1}
      aria-valuemax={totalSteps}
      aria-valuenow={step}
      className="h-2 w-full overflow-hidden rounded-full bg-highlight"
    >
      <div
        className="h-full rounded-full bg-shown-accent transition-[width] duration-300 motion-reduce:transition-none"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
