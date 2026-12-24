import { formatNumber, type FunnelStep } from "@/lib/admin/maths";

const HEIGHT = "h-36 sm:h-44";
// Dark to light green, so the steps read as one shape
const FILLS = ["var(--color-chart-checks)", "color-mix(in srgb, var(--color-chart-checks), var(--color-chart-downloads))", "var(--color-chart-downloads)"];

/*
  Left to right. Each block is as tall as its number, against the biggest step;
  the pale shape joins it to the next one. Everything in the drawing is also in the text.
*/
export default function Funnel({ steps }: { steps: FunnelStep[] }) {
  // Anything above 0 stays visible
  const size = (step: FunnelStep) => (step.value > 0 ? Math.max(3, step.size) : 0);
  return (
    <ol className="grid grid-cols-[5fr_5fr_3fr]">
      {steps.map((step, i) => {
        const from = size(step);
        const to = steps[i + 1] ? size(steps[i + 1]) : 0;
        return (
          <li key={step.title} className="flex min-w-0 flex-col">
            <div className="pr-2">
              <p className="text-sm leading-5 text-muted-foreground">{step.title}</p>
              <p className="mt-1 text-2xl font-medium leading-8 tabular-nums text-foreground">{formatNumber(step.value)}</p>
              <p className="text-sm leading-5 tabular-nums text-foreground">{step.ofFirst}</p>
              <p className="text-sm leading-5 text-muted-foreground">of checks</p>
            </div>
            <div aria-hidden="true" className={`mt-4 flex items-center ${HEIGHT}`}>
              {/* The thin line shows where the block would be when the number is 0 */}
              <div className={`rounded-sm ${step.toNext ? "w-3/5" : "w-full"}`} style={from > 0 ? { height: `${from}%`, background: FILLS[i] } : { height: 1, background: "var(--color-border)" }} />
              {step.toNext && (
                <div
                  className="h-full w-2/5 bg-chart-downloads/15"
                  style={{ clipPath: `polygon(0 ${50 - from / 2}%, 100% ${50 - to / 2}%, 100% ${50 + to / 2}%, 0 ${50 + from / 2}%)` }}
                />
              )}
            </div>
            {step.toNext && <Between step={step.toNext} />}
          </li>
        );
      })}
    </ol>
  );
}

function Between({ step }: { step: NonNullable<FunnelStep["toNext"]> }) {
  return (
    <p className="mt-4 pr-2 text-sm leading-5 tabular-nums text-muted-foreground">
      {step.kind === "same" ? (
        "No drop-off"
      ) : (
        <>
          <span className={`font-medium ${step.kind === "drop" ? "text-error-strong" : "text-success-strong"}`}>
            {step.kind === "drop" ? "−" : "+"}
            {formatNumber(step.count)} ({step.share})
          </span>
          <br />
          {step.kind === "drop" ? "drop-off" : "more than before"}
        </>
      )}
    </p>
  );
}
